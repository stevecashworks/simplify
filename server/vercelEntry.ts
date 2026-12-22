import { attachErrorHandler, createApiApp } from './createApp.ts';

const app = createApiApp();
attachErrorHandler(app);

export default app;
