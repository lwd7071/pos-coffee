import React, { useEffect, useState } from 'react';
import { Frown, Meh, MessageSquareText, Smile } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { useCreateReview } from '../../hooks/useReviews.js';
import { Button } from '../ui/button.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog.jsx';
import { Label } from '../ui/label.jsx';

const RATING_OPTIONS = [
  {
    value: 'SATISFIED',
    label: 'Hài lòng',
    description: 'Trải nghiệm trọn vẹn',
    icon: Smile,
    activeClass: 'border-sage bg-sage/15 text-sage-dark ring-sage/25',
  },
  {
    value: 'NEUTRAL',
    label: 'Bình thường',
    description: 'Ổn, nhưng còn có thể tốt hơn',
    icon: Meh,
    activeClass: 'border-amber bg-amber/15 text-amber-dark ring-amber/25',
  },
  {
    value: 'UNSATISFIED',
    label: 'Chưa hài lòng',
    description: 'Cần quán cải thiện',
    icon: Frown,
    activeClass: 'border-rust bg-rust/10 text-rust-dark ring-rust/25',
  },
];

const MAX_COMMENT_LENGTH = 500;

export default function ReviewModal({ isOpen, onClose, order }) {
  const [rating, setRating] = useState('');
  const [comment, setComment] = useState('');
  const [validationError, setValidationError] = useState('');
  const createReview = useCreateReview();

  const resetForm = () => {
    setRating('');
    setComment('');
    setValidationError('');
  };

  const closeModal = () => {
    resetForm();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) resetForm();
  }, [isOpen]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!rating) {
      setValidationError('Vui lòng chọn mức độ hài lòng.');
      return;
    }

    setValidationError('');
    try {
      await createReview.mutateAsync({
        orderId: order.id,
        rating,
        comment: comment.trim(),
      });
      closeModal();
      toast.success('Cảm ơn bạn đã chia sẻ đánh giá!');
    } catch (error) {
      if (error.response?.status === 409) {
        closeModal();
        toast.error('Đơn hàng này đã được đánh giá trước đó');
        return;
      }
      toast.error(formatApiError(error, 'Không thể gửi đánh giá. Vui lòng thử lại.'));
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !createReview.isPending) closeModal();
      }}
    >
      <DialogContent className="overflow-hidden border-cream-border bg-cream-card p-0 font-sans sm:max-w-xl">
        <div className="border-b border-cream-border bg-linear-to-br from-cream via-cream-card to-amber/10 px-6 py-5">
          <DialogHeader className="pr-8">
            <div className="mb-1 flex size-10 items-center justify-center rounded-2xl bg-coffee text-cream">
              <MessageSquareText className="size-5" />
            </div>
            <DialogTitle className="text-xl font-bold text-coffee">
              Đánh giá đơn hàng #{order?.orderCode}
            </DialogTitle>
            <DialogDescription className="text-coffee-light">
              Một góp ý ngắn giúp ly cà phê tiếp theo của bạn ngon hơn.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 pb-6">
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-coffee">
              Bạn cảm thấy thế nào? <span className="text-rust">*</span>
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {RATING_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = rating === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setRating(option.value);
                      setValidationError('');
                    }}
                    className={`rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 ${
                      selected
                        ? `${option.activeClass} ring-2`
                        : 'border-cream-border bg-white text-coffee hover:border-coffee/30 hover:bg-cream'
                    }`}
                  >
                    <Icon className="mb-2 size-5" />
                    <span className="block text-sm font-bold">{option.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug opacity-75">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
            {validationError && (
              <p role="alert" className="text-xs font-medium text-rust">
                {validationError}
              </p>
            )}
          </fieldset>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="review-comment" className="font-semibold text-coffee">
                Chia sẻ thêm <span className="font-normal text-coffee-light">(không bắt buộc)</span>
              </Label>
              <span className="text-xs tabular-nums text-coffee-light">
                {comment.length}/{MAX_COMMENT_LENGTH}
              </span>
            </div>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={MAX_COMMENT_LENGTH}
              rows={4}
              placeholder="Món bạn thích, điều quán có thể làm tốt hơn..."
              className="w-full resize-none rounded-2xl border border-cream-border bg-white px-3.5 py-3 text-sm text-coffee outline-none transition placeholder:text-coffee-light/60 focus:border-rust focus:ring-2 focus:ring-rust/15"
            />
          </div>

          <DialogFooter className="mx-0 -mb-1 rounded-2xl border border-cream-border bg-cream/70 p-3 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={closeModal}
              disabled={createReview.isPending}
              className="text-coffee-light hover:bg-white hover:text-coffee"
            >
              Để sau
            </Button>
            <Button
              type="submit"
              disabled={createReview.isPending}
              className="bg-rust px-5 text-white hover:bg-rust-dark"
            >
              {createReview.isPending ? 'Đang gửi...' : 'Gửi đánh giá'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}