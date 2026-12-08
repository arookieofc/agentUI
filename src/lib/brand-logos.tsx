import React from 'react';
import { cn } from './utils';

export type BrandKey =
  | 'claude'
  | 'anthropic'
  | 'openai'
  | 'gemini'
  | 'google'
  | 'meta'
  | 'mistral'
  | 'deepseek'
  | 'github'
  | 'linear'
  | 'slack'
  | 'notion'
  | 'figma'
  | 'stripe'
  | 'postgres'
  | 'supabase'
  | 'vercel'
  | 'sentry'
  | 'gmail'
  | 'calendar'
  | 'jira'
  | 'aws'
  | 'hubspot'
  | 'terminal'
  | 'browser'
  | 'finder-folder';

export interface BrandLogoProps {
  name: string;
  size?: number;
  className?: string;
}

export function resolveBrandKey(raw: string): BrandKey | null {
  const s = raw.toLowerCase();
  if (s.includes('claude') || s.includes('anthropic') || s.includes('sonnet') || s.includes('opus') || s.includes('haiku')) return 'claude';
  if (s.includes('openai') || s.includes('gpt') || /\bo[134](-|\b)/.test(s)) return 'openai';
  if (s.includes('gemini')) return 'gemini';
  if (s.includes('google') && !s.includes('calendar') && !s.includes('mail')) return 'google';
  if (s.includes('llama') || s.includes('meta')) return 'meta';
  if (s.includes('mistral')) return 'mistral';
  if (s.includes('deepseek')) return 'deepseek';
  if (s.includes('github') || s.includes('git.') || s.includes('repo.') || s.includes('pr.')) return 'github';
  if (s.includes('linear')) return 'linear';
  if (s.includes('slack')) return 'slack';
  if (s.includes('notion')) return 'notion';
  if (s.includes('figma')) return 'figma';
  if (s.includes('stripe') || s.includes('billing')) return 'stripe';
  if (s.includes('postgres') || s.includes('psql') || s.includes('pg.') || s.includes('sql') || s.includes('db.')) return 'postgres';
  if (s.includes('supabase')) return 'supabase';
  if (s.includes('vercel') || s.includes('deploy')) return 'vercel';
  if (s.includes('sentry')) return 'sentry';
  if (s.includes('gmail') || s.includes('email') || s.includes('mail')) return 'gmail';
  if (s.includes('calendar') || s.includes('gcal')) return 'calendar';
  if (s.includes('jira')) return 'jira';
  if (s.includes('aws') || s.includes('s3')) return 'aws';
  if (s.includes('hubspot') || s.includes('crm')) return 'hubspot';
  if (s.includes('terminal') || s.includes('shell') || s.includes('bash') || s.includes('exec') || s.includes('cli')) return 'terminal';
  if (s.includes('browser') || s.includes('web') || s.includes('search') || s.includes('fetch')) return 'browser';
  if (s.includes('folder')) return 'finder-folder';
  return null;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ name, size = 16, className }) => {
  const key = resolveBrandKey(name);
  const cls = cn('shrink-0 inline-block', className);

  switch (key) {
    case 'claude':
    case 'anthropic':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <g fill="#D97757">
            <rect x="11" y="2" width="2" height="7.5" rx="1" />
            <rect x="11" y="14.5" width="2" height="7.5" rx="1" />
            <rect x="2" y="11" width="7.5" height="2" rx="1" />
            <rect x="14.5" y="11" width="7.5" height="2" rx="1" />
            <rect x="11" y="2.4" width="2" height="7" rx="1" transform="rotate(36 12 12)" />
            <rect x="11" y="2.4" width="2" height="7" rx="1" transform="rotate(72 12 12)" />
            <rect x="11" y="2.4" width="2" height="7" rx="1" transform="rotate(144 12 12)" />
            <rect x="11" y="2.4" width="2" height="7" rx="1" transform="rotate(216 12 12)" />
            <rect x="11" y="2.4" width="2" height="7" rx="1" transform="rotate(252 12 12)" />
            <rect x="11" y="2.4" width="2" height="7" rx="1" transform="rotate(324 12 12)" />
          </g>
          <circle cx="12" cy="12" r="2.2" fill="#D97757" />
        </svg>
      );

    case 'openai':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path
            d="M12 3.2c2.1 0 3.9 1.3 4.6 3.1 1.8.4 3.2 2 3.2 4 0 1.4-.7 2.7-1.8 3.5.3 1.9-.6 3.9-2.3 4.9-1.3.7-2.8.8-4.1.2-1.2 1.4-3.2 2-5.1 1.4-1.8-.6-3-2.2-3.1-4.1-1.6-.9-2.5-2.7-2.2-4.6.2-1.4 1-2.6 2.1-3.3-.2-1.9.8-3.8 2.6-4.7 1.3-.7 2.8-.7 4.1-.1.6-.2 1.3-.3 2-.3Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <polygon
            points="12,8.4 15.1,10.2 15.1,13.8 12,15.6 8.9,13.8 8.9,10.2"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M12 8.4V4.2M15.1 10.2l3.6-2.1M15.1 13.8l3.6 2.1M12 15.6v4.2M8.9 13.8l-3.6 2.1M8.9 10.2L5.3 8.1"
            stroke="currentColor"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'gemini':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <defs>
            <linearGradient id="aui-gemini-g" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4285F4" />
              <stop offset="55%" stopColor="#9B72CB" />
              <stop offset="100%" stopColor="#D96570" />
            </linearGradient>
          </defs>
          <path
            d="M12 2C12.7 7.5 16.5 11.3 22 12C16.5 12.7 12.7 16.5 12 22C11.3 16.5 7.5 12.7 2 12C7.5 11.3 11.3 7.5 12 2Z"
            fill="url(#aui-gemini-g)"
          />
        </svg>
      );

    case 'google':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z" fill="#4285F4" />
          <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.9-1.8-5.7-4.2H3v2.6C4.6 19.7 8 22 12 22Z" fill="#34A853" />
          <path d="M6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H3C2.4 8.9 2 10.4 2 12s.4 3.1 1 4.4l3.3-2.6Z" fill="#FBBC05" />
          <path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 3 14.7 2 12 2 8 2 4.6 4.3 3 7.6l3.3 2.6C7.1 7.8 9.4 6 12 6Z" fill="#EA4335" />
        </svg>
      );

    case 'meta':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path
            d="M4.2 15.8C2.8 13.6 3.5 8.5 6.4 7c2.1-1.1 4 1.1 5.6 4.1 1.6-3 3.5-5.2 5.6-4.1 2.9 1.5 3.6 6.6 2.2 8.8-1.2 1.9-3.5 1.8-5.1-.3L12 11.8l-2.7 3.7c-1.6 2.1-3.9 2.2-5.1.3Z"
            stroke="#0668E1"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'mistral':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="4" width="3.5" height="3.2" rx="0.4" fill="#FFD800" />
          <rect x="17.5" y="4" width="3.5" height="3.2" rx="0.4" fill="#FFD800" />
          <rect x="3" y="7.5" width="7" height="3.2" rx="0.4" fill="#FFAF00" />
          <rect x="14" y="7.5" width="7" height="3.2" rx="0.4" fill="#FFAF00" />
          <rect x="3" y="11" width="18" height="3.2" rx="0.4" fill="#FF8205" />
          <rect x="3" y="14.5" width="3.5" height="3.2" rx="0.4" fill="#FA500F" />
          <rect x="10.25" y="14.5" width="3.5" height="3.2" rx="0.4" fill="#FA500F" />
          <rect x="17.5" y="14.5" width="3.5" height="3.2" rx="0.4" fill="#FA500F" />
          <rect x="3" y="18" width="5" height="2.6" rx="0.4" fill="#E10500" />
          <rect x="16" y="18" width="5" height="2.6" rx="0.4" fill="#E10500" />
        </svg>
      );

    case 'deepseek':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#4D6BFE" fillOpacity="0.14" />
          <path
            d="M5.5 13.5c1.5-4.5 6.8-6.8 11.2-4.6 1.5.7 2.3 2 1.8 3.2-.4 1-1.7 1.3-2.8.8-1-.4-1.5-1.4-2.8-1.4-1.8 0-2.8 1.5-2.4 3.2.4 1.6 2.1 2.4 4.2 1.9 1.6-.4 2.8-1.2 3.8-2.2-1 2.9-4.1 4.8-7.4 4.4-3.3-.4-6.3-2.6-5.6-5.3Z"
            fill="#4D6BFE"
          />
        </svg>
      );

    case 'github':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.38 6.84 9.74.5.1.68-.22.68-.49 0-.24-.01-1.05-.01-1.9-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.72 0 0 .84-.27 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.42.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"
          />
        </svg>
      );

    case 'linear':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#5E6AD2" />
          <path d="M4.6 14.3L9.7 19.4" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M3.7 11.1L12.9 20.3" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M5.2 8.2L15.8 18.8" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'slack':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M6.2 14.2a1.8 1.8 0 1 1-1.8-1.8h1.8v1.8Zm.9 0a1.8 1.8 0 1 1 3.6 0v4.5a1.8 1.8 0 1 1-3.6 0v-4.5Z" fill="#E01E5A" />
          <path d="M9.8 6.2a1.8 1.8 0 1 1 1.8-1.8v1.8H9.8Zm0 .9a1.8 1.8 0 1 1 0 3.6H5.3a1.8 1.8 0 1 1 0-3.6h4.5Z" fill="#36C5F0" />
          <path d="M17.8 9.8a1.8 1.8 0 1 1 1.8 1.8h-1.8V9.8Zm-.9 0a1.8 1.8 0 1 1-3.6 0V5.3a1.8 1.8 0 1 1 3.6 0v4.5Z" fill="#2EB67D" />
          <path d="M14.2 17.8a1.8 1.8 0 1 1-1.8 1.8v-1.8h1.8Zm0-.9a1.8 1.8 0 1 1 0-3.6h4.5a1.8 1.8 0 1 1 0 3.6h-4.5Z" fill="#ECB22E" />
        </svg>
      );

    case 'notion':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.2" stroke="currentColor" strokeWidth="1.65" />
          <path d="M8.5 16.5V7.8l7 8.7V7.8" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'figma':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M9 3h3v6H9a3 3 0 1 1 0-6Z" fill="#F24E1E" />
          <path d="M12 3h3a3 3 0 1 1 0 6h-3V3Z" fill="#FF7262" />
          <path d="M12 9h3a3 3 0 1 1 0 6h-3V9Z" fill="#1ABCFE" />
          <path d="M9 9h3v6H9a3 3 0 1 1 0-6Z" fill="#A259FF" />
          <path d="M9 15h3v3a3 3 0 1 1-3-3Z" fill="#0ACF83" />
        </svg>
      );

    case 'stripe':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#635BFF" />
          <path
            d="M11.1 9.5c0-.7.6-1 1.5-1 1.3 0 2.8.4 3.8 1V6.6c-1.1-.4-2.3-.7-3.8-.7-2.9 0-4.8 1.5-4.8 3.9 0 3.7 5.2 3.1 5.2 4.7 0 .8-.7 1.1-1.7 1.1-1.5 0-3.2-.6-4.4-1.4v3c1.3.6 2.8.9 4.4.9 3 0 5-1.4 5-3.9 0-4-5.2-3.3-5.2-4.7Z"
            fill="#fff"
          />
        </svg>
      );

    case 'postgres':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <ellipse cx="12" cy="6.5" rx="7.5" ry="3.2" fill="#336791" fillOpacity="0.18" stroke="#336791" strokeWidth="1.65" />
          <path d="M4.5 6.5v10.5c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2V6.5" stroke="#336791" strokeWidth="1.65" />
          <path d="M4.5 11.8c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2" stroke="#336791" strokeWidth="1.5" />
        </svg>
      );

    case 'supabase':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M13.2 20.6c-.5.7-1.6.3-1.6-.5v-6.6h7.2c1.1 0 1.7 1.3 1 2.1l-6.6 5Z" fill="#3ECF8E" />
          <path d="M10.8 3.4c.5-.7 1.6-.3 1.6.5v6.6H5.2c-1.1 0-1.7-1.3-1-2.1l6.6-5Z" fill="#249361" />
        </svg>
      );

    case 'vercel':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={cls} aria-hidden="true">
          <path d="M12 4L21.5 20H2.5L12 4Z" />
        </svg>
      );

    case 'sentry':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M12.9 4.4a1.1 1.1 0 0 0-1.8 0L4.2 16.4a1.1 1.1 0 0 0 .9 1.6h3.2c0-2.6-1.4-4.9-3.6-6.2" stroke="#6C5FC7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 4.5l7 12a1 1 0 0 1-.9 1.5h-4.5c0-4.6-2.5-8.5-6.2-10.6" stroke="#6C5FC7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'gmail':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" fill="#EA4335" fillOpacity="0.12" stroke="#EA4335" strokeWidth="1.5" />
          <path d="M4.5 7.5L12 13l7.5-5.5" stroke="#EA4335" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'calendar':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3.5" y="4.5" width="17" height="16" rx="3" fill="#4285F4" fillOpacity="0.12" stroke="#4285F4" strokeWidth="1.6" />
          <path d="M3.5 9.5h17" stroke="#4285F4" strokeWidth="1.5" />
          <path d="M8.5 3v3M15.5 3v3" stroke="#4285F4" strokeWidth="1.7" strokeLinecap="round" />
          <text x="12" y="17" textAnchor="middle" fontSize="7" fontWeight="700" fill="#4285F4" fontFamily="Inter, sans-serif">31</text>
        </svg>
      );

    case 'jira':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M20.2 11.3L12.7 3.8 12 3.1 6.3 8.8l-2.5 2.5a1 1 0 0 0 0 1.4l5.2 5.2 3 3 5.7-5.7.1-.1 2.4-2.4a1 1 0 0 0 0-1.4ZM12 14.5L9.5 12 12 9.5 14.5 12 12 14.5Z" fill="#2684FF" />
        </svg>
      );

    case 'aws':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M6.5 13.5l2.2-6.5h1.8l2.2 6.5M7.2 11.4h4.8" stroke="#FF9900" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13.6 7l1.3 6.5 1.5-4.3 1.5 4.3L19.2 7" stroke="#FF9900" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4.5 17.2c4.4 2.8 10.6 2.8 15 0" stroke="#FF9900" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'hubspot':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="13.5" cy="12" r="3.4" stroke="#FF7A59" strokeWidth="1.9" />
          <circle cx="13.5" cy="5" r="1.6" fill="#FF7A59" />
          <circle cx="19.5" cy="15.5" r="1.6" fill="#FF7A59" />
          <circle cx="6.5" cy="16" r="2.2" stroke="#FF7A59" strokeWidth="1.7" />
          <path d="M13.5 6.6v2M16.4 13.7l1.8 1M10.7 13.9l-2.3 1.2" stroke="#FF7A59" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'terminal':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="2.5" y="4" width="19" height="16" rx="3.5" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />
          <path d="M7 9.5l3 2.5-3 2.5" stroke="#4ADE80" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 14.5h4.5" stroke="#E4E4E7" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'browser':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="8.8" fill="#1D93D2" fillOpacity="0.12" stroke="#1D93D2" strokeWidth="1.6" />
          <ellipse cx="12" cy="12" rx="4" ry="8.8" stroke="#1D93D2" strokeWidth="1.4" />
          <path d="M3.5 12h17M5 8h14M5 16h14" stroke="#1D93D2" strokeWidth="1.3" />
        </svg>
      );

    case 'finder-folder':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4.2c.6 0 1.2.3 1.6.8l1.1 1.4h6.7A2.2 2.2 0 0 1 21 9.4v8.4a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#5AC8FA" />
          <path d="M3 9.2h18v8.6a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.2Z" fill="#38BDF8" />
          <path d="M3 9.2h18" stroke="#BAE6FD" strokeWidth="0.9" />
        </svg>
      );

    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="var(--muted-bg)" stroke="var(--border)" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="3" fill="#1d93d2" />
        </svg>
      );
  }
};
