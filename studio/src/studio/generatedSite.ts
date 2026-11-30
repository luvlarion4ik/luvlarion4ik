import { startStudioProject, type StudioProject } from './project'
import { siteDesigns, type SiteDesignStyle } from './siteDesign'
import { newSiteSession, saveSession } from './workflow'

export function startGeneratedSite(project: StudioProject, idea: string, style: SiteDesignStyle): boolean {
  const session = newSiteSession(project)
  session.source = 'codex'
  session.hasDraft = true
  session.answers = {
    ...session.answers,
    name: project.name,
    idea,
    action: project.actionLabel,
    offerings: project.items.map(item => item.price ? item.name + ' — ' + item.price + ' ₽' : item.name).join('\n'),
    tone: siteDesigns.find(design => design.id === style)!.label,
  }
  return startStudioProject(project) && saveSession(session)
}
