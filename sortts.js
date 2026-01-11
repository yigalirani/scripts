#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

// 1. Define Groups and their associated Comment Headers
const GROUPS = [
  { id: 'env', label: 'Language and Environment', keys: ['target', 'lib', 'jsx', 'experimentalDecorators', 'emitDecoratorMetadata'] },
  { id: 'modules', label: 'Modules', keys: ['module', 'moduleResolution', 'baseUrl', 'paths', 'types', 'typeRoots', 'esModuleInterop'] },
  { id: 'js', label: 'JavaScript Support', keys: ['allowJs', 'checkJs', 'maxNodeModuleJsDepth'] },
  { id: 'emit', label: 'Emit', keys: ['rootDir', 'outDir', 'declaration', 'emitDeclarationOnly', 'sourceMap', 'removeComments', 'noEmit'] },
  { id: 'interop', label: 'Interop Constraints', keys: ['isolatedModules', 'allowSyntheticDefaultImports', 'allowImportingTsExtensions', 'forceConsistentCasingInFileNames'] },
  { id: 'checking', label: 'Type Checking', keys: ['strict', 'strictNullChecks', 'noUncheckedIndexedAccess', 'noImplicitAny', 'allowUnreachableCode', 'noUnusedLocals', 'noUnusedParameters'] },
  { id: 'completeness', label: 'Completeness', keys: ['skipLibCheck', 'skipDefaultLibCheck'] }
];

const TOP_LEVEL_ORDER = ['extends', 'compilerOptions', 'include', 'exclude', 'references'];

function sortAndComment(filePath) {
  if (!fs.existsSync(filePath)) return console.error('File not found');

  const raw = fs.readFileSync(filePath, 'utf-8');
  const json = JSON.parse(raw.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''));

  // Prepare the sorted compilerOptions object
  const originalOptions = json.compilerOptions || {};
  const sortedOptions = {};
  const keyToGroupMap = {};

  // Sort within groups
  GROUPS.forEach(group => {
    const keysInConfig = group.keys.filter(k => k in originalOptions).sort();
    keysInConfig.forEach(k => {
      sortedOptions[k] = originalOptions[k];
      keyToGroupMap[k] = group.label;
    });
  });

  // Add any leftover keys that weren't in our group definition
  Object.keys(originalOptions).forEach(k => {
    if (!(k in sortedOptions)) sortedOptions[k] = originalOptions[k];
  });

  // Build the final top-level object
  const finalConfig = {};
  TOP_LEVEL_ORDER.forEach(key => {
    if (json[key]) {
      finalConfig[key] = (key === 'compilerOptions') ? sortedOptions : json[key];
    }
  });

  // Convert to string and Inject Comments
  let output = JSON.stringify(finalConfig, null, 2);
  const usedHeaders = new Set();

  // Logic to insert comments before the first key of each group
  Object.keys(sortedOptions).forEach(key => {
    const groupLabel = keyToGroupMap[key];
    if (groupLabel && !usedHeaders.has(groupLabel)) {
      const searchString = `"${key}":`;
      const commentPadding = "    "; // Matching 4-space indent
      output = output.replace(
        searchString, 
        `/* ${groupLabel} */\n${commentPadding}${searchString}`
      );
      usedHeaders.add(groupLabel);
    }
  });

  fs.writeFileSync(filePath, output);
  console.log(`✅ Sorted and commented: ${filePath}`);
}

sortAndComment(path.resolve(process.argv[2] || 'tsconfig.json'));