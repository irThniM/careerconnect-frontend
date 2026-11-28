import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

function moduleUrl(file, dependencies = {}) {
  let source = readFileSync(new URL(file, import.meta.url), 'utf8');
  for (const [path, url] of Object.entries(dependencies)) source = source.replace(path, url);
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  return 'data:text/javascript;base64,' + Buffer.from(compiled.outputText).toString('base64');
}
const { createCvDraft, readCvList } = await import(moduleUrl('../src/features/cv-builder/cvDocument.ts', {
  '../../components/candidate/profile/profileTypes': moduleUrl('../src/components/candidate/profile/profileTypes.ts'),
}));

test('draft uses CV contact and fills blank fields while preserving profile edits and uncatalogued skills', () => {
  const certificate = { title: 'Chứng chỉ mẫu', organization: 'Đơn vị cấp', period: '2025', description: 'Cấp độ 2' };
  const draft = createCvDraft({
    email: 'login@example.test', professionalTitle: 'Kiểm thử viên', phoneNumber: ' ', skills: ['Flutter'],
    resume: {
      contactEmail: 'cv@example.test', suggestedProfessionalTitle: 'Thực tập sinh', suggestedPhoneNumber: '0901234567',
      extractedSkills: ['flutter', 'Quản lý thời gian'], languages: ['Tiếng Anh B2'], certifications: [certificate],
    },
  });
  assert.equal(draft.email, 'cv@example.test');
  assert.equal(draft.position, 'Kiểm thử viên');
  assert.equal(draft.phone, '0901234567');
  assert.equal(draft.skills, 'Flutter\nQuản lý thời gian');
  assert.equal(draft.languages, 'Tiếng Anh B2');
  assert.deepEqual(draft.sections.certifications, [{ id: 1, ...certificate }]);
});

test('a comma inside a skill qualification stays with the skill in the preview', () => {
  assert.deepEqual(readCvList('Python (OOP, RESTful API)\nC#, SQL'), ['Python (OOP, RESTful API)', 'C#', 'SQL']);
});

test('older CV data still populates a draft', () => {
  const draft = createCvDraft({ email: 'login@example.test', skills: ['SQL'], resume: { projects: [{ title: 'Website' }] } });
  assert.equal(draft.email, 'login@example.test');
  assert.equal(draft.skills, 'SQL');
  assert.equal(draft.sections.projects[0].title, 'Website');
  assert.deepEqual(draft.sections.certifications, []);
});
