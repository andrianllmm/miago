export class StorageNotConfiguredError extends Error {
  constructor() {
    super('Image storage is not configured');
    this.name = 'StorageNotConfiguredError';
  }
}

export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidImageError';
  }
}
