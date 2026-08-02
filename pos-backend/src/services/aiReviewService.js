import Groq from 'groq-sdk';

/**
 * Singleton to manage Groq instance and API key validation.
 */
function createGroqClient() {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        return null;
    }
    return new Groq({ apiKey });
}

/**
 * Generate a consolidated review report based on analytics data.
 * @param {Object} params
 * @param {string} params.period 
 * @param {number} params.totalReviews 
 * @param {Object} params.counts { SATISFIED, NEUTRAL, UNSATISFIED }
 * @param {Array} params.comments [{ rating, comment }]
 * @returns {Promise<Object|null>}
 */
export async function generateReviewReport({ period, totalReviews, counts, comments }) {
    let timeout;
    try {
        const groq = createGroqClient();
        if (!groq) return null;

        const prompt = `
            Phân tích các đánh giá sau trong khoảng thời gian ${period}:
            Tổng số đánh giá: ${totalReviews}
            Hài lòng: ${counts.SATISFIED || 0}
            Bình thường: ${counts.NEUTRAL || 0}
            Chưa hài lòng: ${counts.UNSATISFIED || 0}

            Danh sách nhận xét:
            ${comments.map(c => `- [${c.rating}]: ${c.comment}`).join('\n')}

            Hãy trả về một JSON có cấu trúc chính xác như sau:
            {
                "summary": "Nhận xét tổng quan (1-2 câu)",
                "strengths": ["Điểm mạnh 1", "Điểm mạnh 2"],
                "weaknesses": ["Điểm yếu 1", "Điểm yếu 2"],
                "recommendation": "Đề xuất cải thiện ngắn gọn"
            }
        `;

        const controller = new AbortController();
        timeout = setTimeout(() => controller.abort(), 15000);

        const chatCompletion = await groq.chat.completions.create({
            model: 'openai/gpt-oss-120b',
            messages: [
                {
                    role: 'system',
                    content: 'Bạn là chuyên gia phân tích dữ liệu. Trả lời CHỈ bằng JSON thuần, không markdown, không giải thích.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            response_format: { type: 'json_object' }
        }, { signal: controller.signal });

        clearTimeout(timeout);

        const content = chatCompletion.choices[0]?.message?.content;
        return JSON.parse(content);
    } catch (error) {
        console.error('AI generate review report failed:', error);
        return null;
    } finally {
        if (timeout) clearTimeout(timeout);
    }
}