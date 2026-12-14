export const useSiteUrl = () => {
  const config = useRuntimeConfig();
  return String(config.public.siteUrl || "").replace(/\/+$/, "");
};
