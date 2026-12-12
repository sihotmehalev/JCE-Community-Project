interface RequesterEmptyStateProps {
  text: string;
}

export default function RequesterEmptyState({ text }: RequesterEmptyStateProps) {
  return (
    <p className="rounded-lg border border-orange-100 bg-orange-100 px-6 py-4 text-orange-700">
      {text}
    </p>
  );
}
