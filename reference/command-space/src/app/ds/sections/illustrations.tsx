"use client"

import { Illustration, illustrationAsset, illustrationNames } from "@/components/illustrations"
import { DS_GUTTER_X } from "../ds-page-section"
import { DS_BODY, DS_BODY_STRONG } from "../ds-type"

/** Read the app catalog directly so new drawings appear here automatically. */
export function IllustrationsSection() {
  return (
    <div className={`${DS_GUTTER_X} space-y-8 pt-6`}>
      <p className={DS_BODY}>Playful ink drawings for empty spaces, invitations, and getting started. Use the appearance controls to compare light and dark.</p>
      <p className={DS_BODY}>Micro-spots introduce card actions: Create project and Add note. They use dedicated drawings in the shared micro frame; populated cards and compact action rows retain their glyphs.</p>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {illustrationNames.map(name => {
          const asset = illustrationAsset(name)
          return (
            <figure key={name} className="min-w-0 rounded-xl border border-border bg-card p-5">
              <div className="flex justify-center"><Illustration name={name} /></div>
              <figcaption className="pt-4">
                <h2 className={DS_BODY_STRONG}>{asset.title}</h2>
                <p className={`pt-1 ${DS_BODY}`}>{asset.description}</p>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </div>
  )
}
