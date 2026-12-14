export type FindingSeverity = 'critical' | 'warning' | 'info'

export type DiffLine = {
    kind: 'context' | 'addition' | 'deletion'
    oldLine?: number
    newLine?: number
    content: string
}

export type ChangedFile = {
    path: string
    additions: number
    deletions: number
    diff: DiffLine[]
}

export type ReviewFinding = {
    id: string
    severity: FindingSeverity
    title: string
    description: string
    filePath: string
    line: number
    suggestion: string
}