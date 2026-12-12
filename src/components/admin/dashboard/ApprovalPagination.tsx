import { Button } from "../../ui/Button";

interface ApprovalPaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

export default function ApprovalPagination({
  page,
  pageCount,
  onPageChange,
}: ApprovalPaginationProps) {
  return (
    <div className="flex justify-between items-center mt-4">
      <Button
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        variant="outline"
      >
        הקודם
      </Button>
      <span className="text-orange-700">עמוד {page} מתוך {pageCount}</span>
      <Button
        onClick={() => onPageChange(Math.min(pageCount, page + 1))}
        disabled={page === pageCount}
        variant="outline"
      >
        הבא
      </Button>
    </div>
  );
}
