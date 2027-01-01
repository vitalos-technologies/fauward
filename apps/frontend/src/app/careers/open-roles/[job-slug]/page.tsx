import CareersJobListingPage from "@/components/careers/CareersJobListingPage";
import { getCareersConfig } from "@/lib/careers-jobs";

export default async function JobListingRoute({ params }: { params: Promise<{ "job-slug": string }> }) {
  const { jobsSheetId, appsScriptUrl } = getCareersConfig();

  return (
    <CareersJobListingPage
      jobSlug={(await params)["job-slug"]}
      jobsSheetId={jobsSheetId}
      appsScriptUrl={appsScriptUrl}
    />
  );
}
