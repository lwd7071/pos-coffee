import React, { useEffect, useState } from 'react';
import { Frown, Loader2, Meh, MessageSquareHeart, Smile } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { useCreateReview } from '../../hooks/useReviews.js';
import { Button } from '../../components/ui/button.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.jsx';

const RATING_OPTIONS = [
  {
    value: 'SATISFIED',
    label: 'Hài lòng',
    description: 'Trải nghiệm rất tốt',
    icon: Smile,
    selectedClass: 'border-sage bg-sage/15 text-sage-dark',
  },
  {
    value: 'NEUTRAL',
    label: 'Bình thường',
    description: 'Trải nghiệm ổn',
    icon: Meh,
    selectedClass: 'border-amber bg-amber/15 text-amber-dark',
  },
  {
    value: 'UNSATISFIED',
    label: 'Chưa hài lòng',
    description: 'Cần cải thiện',
    icon: Frown,
    selectedClass: 'border-rust bg-rust/10 text-rust-dark',
  },
];

export default function ReviewModal({ open, onOpenChange, order }) {
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const createReview = useCreateReview();

  useEffect(() => {
    if (!open) {
      setRating('');
      setComment('');
      setErrorMessage('');
    }
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!rating) {
      setErrorMessage('Vui lòng chọn mức độ hài lòng.');
      return;
    }

    setErrorMessage('');
    try {
      await createReview.mutateAsync({
        orderId: order.id,
        rating,
        comment: comment.trim() || undefined,
      });
      onOpenChange(false);
      toast.success('Cảm ơn bạn đã đánh giá đơn hàng.');
    } catch (error) {
      if (error.response?.status === 409) {
        onOpenChange(false);
        toast.error('Đơn hàng này đã được đánh giá trước đó');
        return;
      }
      const message = formatApiError(error, 'Không thể gửi đánh giá. Vui lòng thử lại.');
      setErrorMessage(message);
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (!createReview.isPending) onOpenChange(nextOpen);
    }}>
      <DialogContent className="overflow-hidden border-amber-900/10 bg-cream-card p-0 font-sans shadow-2xl sm:max-w-lg">
        <div className="border-b border-amber-900/10 bg-linear-to-br from-cream via-cream-card to-amber/10 px-6 py-5">
          <DialogHeader className="pr-8">
            <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-2xl bg-rust/10 text-rust">
              <MessageSquareHeart className="h-5 w-5" />
            </div>
            <DialogTitle className="text-xl font-bold text-coffee">
              Đánh giá đơn #{order?.orderCode}
            </DialogTitle>
            <DialogDescription className="text-coffee-light">
              Chia sẻ cảm nhận để quán phục vụ bạn tốt hơn trong lần tới.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 pb-6">
          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-coffee">
              Mức độ hài lòng <span className="text-rust">*</span>
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {RATING_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = rating === option.value;
                return (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-2xl border p-3 text-center transition-all focus-within:ring-2 focus-within:ring-rust/40 ${
                      selected
                        ? option.selectedClass
                        : 'border-amber-900/10 bg-white text-coffee-light hover:border-amber-900/25 hover:bg-cream'
                    }`}
                  >
                    <input
                      type="radio"
                      name="rating"
                      value={option.value}
                      checked={selected}
                      onChange={() => {
                        setRating(option.value);
                        setErrorMessage('');
                      }}
                      className="sr-only"
                    />
                    <Icon className="mx-auto mb-2 h-6 w-6" />
                    <span className="block text-sm font-bold">{option.label}</span>
                    <span className="mt-0.5 block text-[11px] opacity-75">{option.description}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="review-comment" className="text-sm font-bold text-coffee">
                Nhận xét <span className="font-normal text-coffee-light">(không bắt buộc)</span>
              </label>
              <span className="text-xs tabular-nums text-coffee-light">{comment.length}/500</span>
            </div>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={500}
              rows={4}
              disabled={createReview.isPending}
              placeholder="Món uống, cách phục vụ hoặc điều bạn muốn quán cải thiện..."
              className="w-full resize-none rounded-2xl border border-amber-900/15 bg-white px-4 py-3 text-sm text-coffee outline-none transition placeholder:text-coffee-light/60 focus:border-rust focus:ring-2 focus:ring-rust/15 disabled:opacity-60"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="rounded-xl bg-rust/10 px-3 py-2 text-sm font-medium text-rust-dark">
              {errorMessage}
            </p>
          )}

          <DialogFooter className="-mx-6 -mb-6 border-amber-900/10 bg-cream/70 px-6 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={createReview.isPending}
              className="border-amber-900/15 bg-white text-coffee hover:bg-cream-dark"
            >
              Để sau
            </Button>
            <Button
              type="submit"
              disabled={createReview.isPending}
              className="bg-rust px-5 font-bold text-white hover:bg-rust-dark"
            >
              {createReview.isPending ? (
                <><Loader2 className="animate-spin" /> Đang gửi...</>
              ) : (
                'Gửi đánh giá'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}