import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';

export const descriptionExtensions = [
  StarterKit.configure({ link: { openOnClick: false } }),
  Image.configure({ inline: true }),
  TableKit,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
];
