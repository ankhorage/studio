import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
type Project = Readonly<{ id: string; name: string; updatedAt: string }>;
type Template = Readonly<{ category: string; slug: string; name: string }>;
const apiBase = process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:3333';
/*** Render the root Studio workspace backed by the local Projects host. */
export default function StudioWorkspaceScreen() {
  const [projects, setProjects] = useState<readonly Project[]>([]);
  const [templates, setTemplates] = useState<readonly Template[]>([]);
  const [name, setName] = useState('');
  const [status, setStatus] = useState('Loading workspace…');
  const loadAsync = async () => {
    const [projectResponse, templateResponse] = await Promise.all([
      fetch(`${apiBase}/projects`),
      fetch(`${apiBase}/templates`),
    ]);
    if (!projectResponse.ok || !templateResponse.ok) throw new Error('Studio API is unavailable.');
    setProjects((await projectResponse.json()) as readonly Project[]);
    setTemplates((await templateResponse.json()) as readonly Template[]);
    setStatus('Workspace ready.');
  };
  useEffect(() => {
    queueMicrotask(() => {
      void loadAsync().catch((error: unknown) =>
        setStatus(error instanceof Error ? error.message : 'Load failed.'),
      );
    });
  }, []);
  const createAsync = async () => {
    const response = await fetch(`${apiBase}/projects`, {
      body: JSON.stringify({ name }),
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    });
    if (!response.ok) throw new Error('Create failed.');
    setName('');
    await loadAsync();
    setStatus('Project persisted in the local Projects repository.');
  };
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.title}>Ankhorage Studio</Text>
      <Text style={styles.subtitle}>{status}</Text>
      <View style={styles.card}>
        <Text style={styles.heading}>New project</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Project name"
          style={styles.input}
        />
        <Pressable
          style={styles.button}
          onPress={() =>
            void createAsync().catch((error: unknown) =>
              setStatus(error instanceof Error ? error.message : 'Create failed.'),
            )
          }
        >
          <Text style={styles.buttonText}>Create project</Text>
        </Pressable>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Templates</Text>
        {templates.map((template) => (
          <Text key={`${template.category}/${template.slug}`} style={styles.row}>
            {template.name} · {template.category}/{template.slug}
          </Text>
        ))}
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Projects</Text>
        {projects.length === 0 ? (
          <Text style={styles.row}>No projects yet.</Text>
        ) : (
          projects.map((project) => (
            <Text key={project.id} style={styles.row}>
              {project.name} · {project.id}
            </Text>
          ))
        )}
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  button: { backgroundColor: '#2563eb', borderRadius: 8, padding: 12 },
  buttonText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, gap: 10, padding: 20, width: '100%' },
  heading: { fontSize: 18, fontWeight: '700' },
  input: { borderColor: '#cbd5e1', borderRadius: 8, borderWidth: 1, padding: 12 },
  page: { backgroundColor: '#f1f5f9', gap: 16, minHeight: '100%', padding: 24 },
  row: { color: '#334155' },
  subtitle: { color: '#475569' },
  title: { fontSize: 28, fontWeight: '700' },
});
