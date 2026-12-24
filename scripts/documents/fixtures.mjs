/** BB-01 : documents entièrement fictifs pour la recette Docling. */
import { crc32 } from "node:zlib";

export const SENTINEL = "SENTINELLE-SYNTHETIQUE-42";

/** Archive ZIP sans compression, suffisante pour un DOCX minimal. */
function storedZip(files) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of files) {
    const data = Buffer.from(content);
    const label = Buffer.from(name);
    const fields = Buffer.alloc(26);
    fields.writeUInt16LE(20, 0);
    fields.writeUInt16LE(0x21, 8);
    fields.writeUInt32LE(crc32(data), 10);
    fields.writeUInt32LE(data.length, 14);
    fields.writeUInt32LE(data.length, 18);
    fields.writeUInt16LE(label.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    central.push(
      Buffer.from("PK\x01\x02\x14\x00", "latin1"),
      fields,
      tail,
      label,
    );
    const entry = [Buffer.from("PK\x03\x04", "latin1"), fields, label, data];
    local.push(...entry);
    offset += entry.reduce((size, part) => size + part.length, 0);
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}

function docx() {
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const pkg = "http://schemas.openxmlformats.org/package/2006";
  const office = "http://schemas.openxmlformats.org/officeDocument/2006";
  const main =
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml";
  return storedZip([
    [
      "[Content_Types].xml",
      `${xml}<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${main}"/></Types>`,
    ],
    [
      "_rels/.rels",
      `${xml}<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${office}/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    ],
    [
      "word/document.xml",
      `${xml}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${SENTINEL}</w:t></w:r></w:p></w:body></w:document>`,
    ],
  ]);
}

/** PDF d'une page ; les options ajoutent les défauts que le contrôle doit refuser. */
export function syntheticPdf({
  content = `BT /F1 14 Tf 60 740 Td (${SENTINEL}) Tj ET`,
  catalog = "",
  page = "",
  resources = "",
  trailer = "",
  extra = [],
} = {}) {
  const objects = [
    `<< /Type /Catalog /Pages 2 0 R ${catalog} >>`,
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> ${resources} >> ${page} >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ...extra,
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const position = body.length;
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return `${String(position).padStart(10, "0")} 00000 n \n`;
  });
  const start = body.length;
  const size = objects.length + 1;
  return Buffer.from(
    `${body}xref\n0 ${size}\n0000000000 65535 f \n${offsets.join("")}trailer << /Size ${size} /Root 1 0 R ${trailer} >>\nstartxref\n${start}\n%%EOF`,
    "latin1",
  );
}

export const syntheticDocuments = () => [
  [".docx", docx()],
  [".pdf", syntheticPdf()],
  [".md", Buffer.from(`# Document fictif\n\n${SENTINEL}\n`)],
  [".txt", Buffer.from(`${SENTINEL}\n`)],
];
