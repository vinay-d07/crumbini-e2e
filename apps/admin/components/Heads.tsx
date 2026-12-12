import type { ReactNode } from 'react'
import { InfoTip } from './InfoTip'

/** The title of a page, with its "?" explanation and any buttons. */
export function PageHead({ title, info, children }: { title: ReactNode; info?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <h1>{title}{info && <InfoTip>{info}</InfoTip>}</h1>
      {children && <div className="page-head-actions">{children}</div>}
    </div>
  )
}

/** A section title inside a card, with its "?" explanation. */
export function SectionHead({ id, title, info, as: Tag = 'h2' }: {
  id?: string
  title: ReactNode
  info?: ReactNode
  as?: 'h2' | 'h3'
}) {
  return (
    <Tag id={id} className="section-title">{title}{info && <InfoTip>{info}</InfoTip>}</Tag>
  )
}

/** A fieldset title with its "?" explanation. */
export function Legend({ title, info }: { title: ReactNode; info?: ReactNode }) {
  return <legend>{title}{info && <InfoTip>{info}</InfoTip>}</legend>
}
