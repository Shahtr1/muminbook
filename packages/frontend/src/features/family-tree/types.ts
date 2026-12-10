export interface FamilyTreeMember {
  _id: string;
  uuid: string;
  biblicalName?: string | null;
  islamicName?: string | null;
  arabicName?: string | null;
  lineages: string[];
  parents?: string[];
  label?: string | null;
}
