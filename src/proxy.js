import { NextResponse } from 'next/server';
import { clerkMiddleware } from '@clerk/nextjs/server';

const hasClerk = !!(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
const clerkHandler = hasClerk ? clerkMiddleware() : null;

export default function proxy(req, evt) {
  if (!clerkHandler) return NextResponse.next();
  return clerkHandler(req, evt);
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|mp4)).*)',
    '/(api|trpc)(.*)',
  ],
};
