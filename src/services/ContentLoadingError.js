export class ContentLoadingError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ContentLoadingError';
  }
}
