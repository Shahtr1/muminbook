import { HttpStatusCode } from './status.js';
import AppErrorCode from './appErrorCode.js';

class AppError extends Error {
  constructor(
    public statusCode: HttpStatusCode,
    public message: string,
    public errorCode?: AppErrorCode
  ) {
    super(message);
  }
}

export default AppError;
