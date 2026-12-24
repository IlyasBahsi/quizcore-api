import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { UserView } from '../../users/user.types.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserView | undefined => {
    const request = context.switchToHttp().getRequest<{ user?: UserView }>();
    return request.user;
  },
);
