import { useState } from 'react'
import { projects } from './projects'
import Workspace from './editor/Workspace'

export default function LegacyEditor({ params }: { params: URLSearchParams }) {
  const [activeId, setActiveId] = useState(() => projects.find(project => project.id === params.get('project'))?.id ?? projects[0].id)
  const standalone = params.get('view') === 'demo'
  const visibleProjects = standalone ? projects.filter(project => project.id === activeId) : projects

  function switchProject(id: string) {
    setActiveId(id)
    const url = new URL(window.location.href)
    url.searchParams.set('project', id)
    window.history.replaceState(null, '', url)
  }

  return visibleProjects.map(project => <Workspace standalone={standalone} key={project.id} seed={project} active={activeId === project.id} projects={projects} onProject={switchProject} />)
}
