// Documentation-only identities and membership facts. The product permission
// owner computes capabilities; these records never enter the workspace catalog.
import type { CurrentUser, Project } from "@/lib/domain/workspace"
import type { KeyContextTabProps } from "@/components/workspace/right-panel/key-context-tab"
import { isMyArea, projectPermissions } from "@/lib/permissions"
import { accessRequestsForProject, areas, currentUser, membersByIds } from "@/lib/workspace-data"
import { productGroups } from "@/lib/workspace-navigation-data"
import type { SpacePath } from "@/lib/workspace-hierarchy"

export const dsPermissionUsers = {
  admin: { name: "Sample owner", accent: "var(--workspace-blue)" },
  member: { name: "Sample member", accent: "var(--workspace-blue)" },
  viewer: { name: "Sample visitor", accent: "var(--workspace-blue)" },
} satisfies Record<string, CurrentUser>

export const dsPermissionProject: Project = {
  id: "ds-permission-project",
  name: "Sample permission review",
  accent: "var(--workspace-blue)",
  ownerName: dsPermissionUsers.admin.name,
  members: [dsPermissionUsers.member.name, "Sample reviewer", "Sample contributor", "Sample designer", "Sample analyst"],
  sessions: [],
}

export const dsPermissionViewers = {
  admin: projectPermissions(dsPermissionProject, dsPermissionUsers.admin),
  member: projectPermissions(dsPermissionProject, dsPermissionUsers.member),
  viewer: projectPermissions(dsPermissionProject, dsPermissionUsers.viewer),
}
export const dsPermissionRoster = membersByIds([
  dsPermissionUsers.admin.name,
  ...dsPermissionProject.members!,
])

const memberArea = areas.find((area) => area.id === currentUser.assignedAreaId)
const nonMemberArea = areas.find((area) => !isMyArea(area.id))
if (!memberArea || !nonMemberArea || !memberArea.pods[0]) {
  throw new Error("/ds permissions: expected member and non-member areas and a populated pod")
}
function areaPath(areaId: string): SpacePath {
  const group = productGroups.find((candidate) => candidate.areaIds.includes(areaId))
  return { ...(group ? { productGroupId: group.id } : {}), areaId }
}
export const dsPermissionPaths = {
  memberArea: areaPath(memberArea.id),
  nonMemberArea: areaPath(nonMemberArea.id),
  adminPod: { ...areaPath(memberArea.id), podId: memberArea.pods[0].id },
}
export const dsPermissionAreaLabels = { member: memberArea.name, viewer: nonMemberArea.name }

// Explicit sample rows keep permission specimens populated when product sample
// data is empty. A missing audience inherits the Project's category permission.
export const dsPermissionContextEntries = {
  documents: [{ id: "ds-context-brief", title: "Sample project brief", subtitle: "Reference document" }],
  chats: [{ id: "ds-context-chat", title: "Sample team chat", subtitle: "Team discussion" }],
  meetings: [],
} satisfies KeyContextTabProps["entries"]

export const dsJoinRequests = accessRequestsForProject("demo-review-checklist")
export const dsNoNoteRequests = dsJoinRequests.map((request) => ({ ...request, note: undefined }))
export const dsMixedRequests = [
  ...dsJoinRequests.slice(0, 1),
  ...accessRequestsForProject("local-draft-private-sample"),
]
