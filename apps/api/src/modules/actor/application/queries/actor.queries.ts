import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IActorRepository, ActorRecord, ActorFilters } from "../../domain/actor.repository.interface.js";
import { ActorNotFoundError } from "../../domain/actor.errors.js";
import type { ActorProviderType, ActorGender, ActorAgeGroup, ActorVibe, ActorSetting } from "@repo/types";

export interface ActorDto {
  id: string;
  workspaceId: string | null;
  name: string;
  providerType: ActorProviderType;
  providerId: string;
  thumbnailUrl: string | null;
  previewVideoUrl: string | null;
  gender: ActorGender | null;
  ageGroup: ActorAgeGroup | null;
  vibe: ActorVibe | null;
  setting: ActorSetting | null;
  languages: string[];
  isCustom: boolean;
}

@injectable()
export class GetActorHandler {
  constructor(@inject(TOKENS.ActorRepository) private readonly actors: IActorRepository) {}

  async execute({ actorId }: { actorId: string }): Promise<ActorDto> {
    const actor = await this.actors.findById(actorId);
    if (!actor) throw new ActorNotFoundError(actorId);
    return toActorDto(actor);
  }
}

@injectable()
export class ListActorsHandler {
  constructor(@inject(TOKENS.ActorRepository) private readonly actors: IActorRepository) {}

  async execute(filters: ActorFilters): Promise<ActorDto[]> {
    const actors = await this.actors.list(filters);
    return actors.map(toActorDto);
  }
}

function toActorDto(a: ActorRecord): ActorDto {
  return {
    id: a.id,
    workspaceId: a.workspaceId,
    name: a.name,
    providerType: a.providerType,
    providerId: a.providerId,
    thumbnailUrl: a.thumbnailUrl,
    previewVideoUrl: a.previewVideoUrl,
    gender: a.gender,
    ageGroup: a.ageGroup,
    vibe: a.vibe,
    setting: a.setting,
    languages: a.languages,
    isCustom: a.isCustom,
  };
}
