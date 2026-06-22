import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Markeer een route als publiek (geen JWT vereist). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
