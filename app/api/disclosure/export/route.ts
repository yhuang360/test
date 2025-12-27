import { NextRequest, NextResponse } from 'next/server'
import { DisclosureDoc } from '@/types'
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { disclosure }: { disclosure: DisclosureDoc } = body

    if (!disclosure) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    // Build DOCX document
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            // Title
            new Paragraph({
              text: disclosure.title,
              heading: HeadingLevel.TITLE,
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 },
            }),

            // Field
            new Paragraph({
              text: 'Field of the Invention',
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 200, after: 200 },
            }),
            new Paragraph({
              text: disclosure.field,
              spacing: { after: 400 },
            }),

            // Background
            new Paragraph({
              text: 'Background',
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 200, after: 200 },
            }),
            new Paragraph({
              text: disclosure.background,
              spacing: { after: 400 },
            }),

            // Summary
            new Paragraph({
              text: 'Summary',
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 200, after: 200 },
            }),
            new Paragraph({
              text: disclosure.summary,
              spacing: { after: 400 },
            }),

            // Brief Description of Drawings
            ...(disclosure.briefDescriptionDrawings
              ? [
                  new Paragraph({
                    text: 'Brief Description of Drawings',
                    heading: HeadingLevel.HEADING_1,
                    spacing: { before: 200, after: 200 },
                  }),
                  new Paragraph({
                    text: disclosure.briefDescriptionDrawings,
                    spacing: { after: 400 },
                  }),
                ]
              : []),

            // Detailed Description
            new Paragraph({
              text: 'Detailed Description',
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 200, after: 200 },
            }),
            ...disclosure.detailedDescription
              .split('\n')
              .map(
                (line) =>
                  new Paragraph({
                    text: line,
                    spacing: { after: 200 },
                  })
              ),

            // Advantages
            new Paragraph({
              text: 'Advantages / Technical Effect',
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 400, after: 200 },
            }),
            ...disclosure.advantages
              .split('\n')
              .map(
                (line) =>
                  new Paragraph({
                    text: line,
                    spacing: { after: 200 },
                  })
              ),

            // Example Use Cases
            ...(disclosure.exampleUseCases.length > 0
              ? [
                  new Paragraph({
                    text: 'Example Use Cases',
                    heading: HeadingLevel.HEADING_1,
                    spacing: { before: 400, after: 200 },
                  }),
                  ...disclosure.exampleUseCases.map(
                    (useCase) =>
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: `• ${useCase}`,
                            bullet: { level: 0 },
                          }),
                        ],
                        spacing: { after: 200 },
                      })
                  ),
                ]
              : []),

            // Glossary
            ...(Object.keys(disclosure.glossary).length > 0
              ? [
                  new Paragraph({
                    text: 'Glossary',
                    heading: HeadingLevel.HEADING_1,
                    spacing: { before: 400, after: 200 },
                  }),
                  ...Object.entries(disclosure.glossary).map(
                    ([term, definition]) =>
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: `${term}: `,
                            bold: true,
                          }),
                          new TextRun({
                            text: definition,
                          }),
                        ],
                        spacing: { after: 200 },
                      })
                  ),
                ]
              : []),

            // Claim Set
            ...(disclosure.claimSet && disclosure.claimSet.length > 0
              ? [
                  new Paragraph({
                    text: 'Claims',
                    heading: HeadingLevel.HEADING_1,
                    spacing: { before: 400, after: 200 },
                  }),
                  ...disclosure.claimSet.map(
                    (claim, idx) =>
                      new Paragraph({
                        text: `${idx + 1}. ${claim}`,
                        spacing: { after: 300 },
                      })
                  ),
                ]
              : []),

            // Prior Art Appendix
            ...(disclosure.priorArtAppendix && disclosure.priorArtAppendix.length > 0
              ? [
                  new Paragraph({
                    text: 'Prior Art Appendix',
                    heading: HeadingLevel.HEADING_1,
                    spacing: { before: 400, after: 200 },
                  }),
                  ...disclosure.priorArtAppendix.map(
                    (art) =>
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: art.title,
                            bold: true,
                          }),
                          new TextRun({
                            text: `\n${art.publicationNumber || ''} (${art.publicationDate || ''})\n`,
                          }),
                          new TextRun({
                            text: art.summary,
                          }),
                        ],
                        spacing: { after: 300 },
                      })
                  ),
                ]
              : []),
          ],
        },
      ],
    })

    // Generate buffer
    const buffer = await Packer.toBuffer(doc)

    // Return as blob
    return new NextResponse(buffer, {
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="disclosure.docx"`,
      },
    })
  } catch (error) {
    console.error('Export disclosure error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}





