export interface AIProvider {
  // Returns the diagnosis in Markdown, or throws when there is none
  analyze(errorContext: string): Promise<string>;
}
