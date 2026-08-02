export class SupabaseStorageAdapter {
  constructor({ client, clientFactory, bucket = 'pos-images' }) {
    this.client = client;
    this.clientFactory = clientFactory;
    this.bucket = bucket;
  }

  async getClient() {
    if (!this.client) {
      this.client = await this.clientFactory();
    }
    return this.client;
  }

  async getBucket() {
    const client = await this.getClient();
    return client.storage.from(this.bucket);
  }

  async upload(storagePath, file) {
    const bucket = await this.getBucket();
    const { error } = await bucket.upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw error;
  }

  async delete(storagePath) {
    const bucket = await this.getBucket();
    const { error } = await bucket.remove([storagePath]);
    if (error) throw error;
    return true;
  }

  async publicUrl(storagePath) {
    const bucket = await this.getBucket();
    return bucket.getPublicUrl(storagePath).data.publicUrl;
  }

  pathFromPublicUrl(value) {
    const marker = `/public/${this.bucket}/`;
    const markerIndex = value.indexOf(marker);
    return markerIndex === -1
      ? value
      : decodeURIComponent(value.slice(markerIndex + marker.length));
  }
}
