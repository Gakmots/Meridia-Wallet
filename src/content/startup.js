export async function runContentScript({ main, ...options }, Context) {
  return await main(new Context("content", options));
}
