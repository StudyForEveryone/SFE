export const notificationKeys = {
  unread: (viewer: string) => ['notifications', 'unread', viewer] as const,
  list: (viewer: string) => ['notifications', 'list', viewer] as const,
};
