// Inline SVG icon set shared by the auth screens (and available anywhere).
// Moved out of App.jsx unchanged.

export function Icon({ paths, className = "" }) {
  return (
    <svg
      className={["auth-icon", className].filter(Boolean).join(" ")}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths}
    </svg>
  );
}

export const UsersIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    }
  />
);

export const MailIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-10 6L2 7" />
      </>
    }
  />
);

export const LockIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </>
    }
  />
);

export const UserIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </>
    }
  />
);

export const CalendarIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </>
    }
  />
);

export const AtIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" />
      </>
    }
  />
);

export const HomeIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M3 9.5 12 3l9 6.5" />
        <path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10" />
        <path d="M9 21v-6h6v6" />
      </>
    }
  />
);

export const MessageIcon = (props) => (
  <Icon
    {...props}
    paths={
      <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7A8.38 8.38 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3 8.38 8.38 0 0 1 21 11.5Z" />
    }
  />
);

export const SmileIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
        <path d="M9 9h.01" />
        <path d="M15 9h.01" />
      </>
    }
  />
);

export const LinkIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </>
    }
  />
);

export const BellIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </>
    }
  />
);

export const ShareIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
      </>
    }
  />
);

export const ArrowRightIcon = (props) => (
  <Icon {...props} paths={<><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>} />
);

export const EyeIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    }
  />
);

export const EyeOffIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M9.88 9.88a3 3 0 0 0 4.24 4.24" />
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </>
    }
  />
);

export const CheckIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M20 6 9 17l-5-5" />
      </>
    }
  />
);

export const AlertCircleIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </>
    }
  />
);

export const ChevronDownIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="m6 9 6 6 6-6" />
      </>
    }
  />
);

export const UploadCloudIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M16 16 12 12l-4 4" />
        <path d="M12 12v9" />
        <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
        <path d="M16 16h1a3 3 0 0 0 0-6" />
      </>
    }
  />
);

export const XIcon = (props) => (
  <Icon
    {...props}
    paths={
      <>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </>
    }
  />
);
