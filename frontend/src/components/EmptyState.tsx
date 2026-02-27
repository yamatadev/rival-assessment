interface EmptyStateProps {
  message: string;
}

export default function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="text-center py-20">
      <div className="text-5xl mb-4 opacity-30">✍️</div>
      <p className="text-zinc-400 text-lg">{message}</p>
    </div>
  );
}
