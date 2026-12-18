export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const {startPublishingScheduler} = await import('./src/workflow/instagram');
    startPublishingScheduler();
  }
}
