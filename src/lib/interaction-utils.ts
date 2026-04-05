import type { Interaction, TimelineEvent, User } from "../types/domain";

export function interactionToTimelineEvent(interaction: Interaction, users: User[]): TimelineEvent {
  const actor = users.find((user) => user.id === interaction.actorId)?.name ?? "System";
  return {
    id: interaction.id,
    title: `${interaction.interactionType} logged`,
    description: interaction.summary,
    timestamp: interaction.timestamp,
    actor,
    visibleTo: [
      "sales_manager",
      "sales_head",
      "finance_team",
      "logistics_team",
      "operations_team",
      "admin",
    ],
  };
}
