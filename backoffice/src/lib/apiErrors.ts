// RTK Query puts the HTTP status in error.status. 404 = it doesn't exist; 400 = the id is not valid
export function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error.status === 404 || error.status === 400)
  );
}
