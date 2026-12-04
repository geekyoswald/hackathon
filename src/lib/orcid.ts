import type { LinkedWork } from "./talent";

export type OrcidWork = Pick<
  LinkedWork,
  "type" | "external_id" | "title" | "description" | "url" | "metadata"
>;

/** Implement this against ORCID OAuth + the public API to replace the mock. */
export interface OrcidProvider {
  authorize(): Promise<{ orcidId: string }>;
  fetchWorks(orcidId: string): Promise<OrcidWork[]>;
}

/** ORCID's documented sample iD; the works are fictional. */
export const mockOrcidProvider: OrcidProvider = {
  authorize: async () => ({ orcidId: "0000-0002-1825-0097" }),
  fetchWorks: async (orcidId) => [
    {
      type: "paper",
      external_id: "orcid-demo-work",
      title: "Reproducible signal processing for student research",
      description: "Mock ORCID work fetched for the fictional demo profile.",
      url: `https://orcid.org/${orcidId}`,
      metadata: {
        authors: ["Lena Fischer"],
        year: 2026,
        venue: "OVGU student research series (fictional demo)",
        abstract: "A reproducible approach to signal processing with explicit limitations.",
        domain: "Computer science",
      },
    },
  ],
};
