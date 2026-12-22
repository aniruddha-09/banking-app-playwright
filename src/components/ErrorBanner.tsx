type ErrorBannerProps = {
  message: string;
  onRetry?: () => void;
};

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
    >
      <p>{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-9 items-center justify-center rounded-md bg-white px-3 font-medium text-danger ring-1 ring-rose-200 hover:bg-rose-100"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
