// Set environment variables for API tests
process.env.RATE_LIMIT_THRESHOLD = process.env.RATE_LIMIT_THRESHOLD || '60';
process.env.EXTERNAL_API_KEY = process.env.EXTERNAL_API_KEY || 'test-key-for-api-tests';

beforeAll(async () => {
  if (!console.error.mock) {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  }
});

afterAll(async () => {
  if (console.error.mock) {
    console.error.mockRestore();
  }
});
