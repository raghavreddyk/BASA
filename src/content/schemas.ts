import { z } from 'zod';
export const schemas = {
  pages: {
    home: z.object({
      "hero": z.object({
        "headline": z.string(),
        "subheadline": z.string(),
        "searchPlaceholder": z.string()
      }),
      "featuredProperties": z.object({
        "sectionLabel": z.string(),
        "sectionHeading": z.string(),
        "properties": z.array(z.object({
          "id": z.string(),
          "name": z.string(),
          "location": z.string(),
          "pricePerNight": z.string(),
          "tag": z.string(),
          "description": z.string()
        }))
      }),
      "howItWorks": z.object({
        "sectionLabel": z.string(),
        "sectionHeading": z.string(),
        "steps": z.array(z.object({
          "id": z.string(),
          "number": z.string(),
          "title": z.string(),
          "description": z.string()
        }))
      }),
      "ownerCta": z.object({
        "sectionLabel": z.string(),
        "headline": z.string(),
        "subheadline": z.string(),
        "benefits": z.array(z.string()),
        "ctaText": z.string(),
        "ctaHref": z.string()
      }),
      "stats": z.array(z.object({
        "id": z.string(),
        "value": z.string(),
        "label": z.string()
      })),
      "PROPERTY_TYPES": z.array(z.string()),
      "AUDIENCE_CHIPS": z.array(z.object({
        "id": z.string(),
        "label": z.string()
      }))
    }),
    properties: z.object({
      "hero": z.object({
        "headline": z.string(),
        "subheadline": z.string()
      }),
      "filters": z.object({
        "locationLabel": z.string(),
        "typeLabel": z.string(),
        "priceLabel": z.string(),
        "locations": z.array(z.string()),
        "types": z.array(z.string()),
        "priceRanges": z.array(z.string())
      }),
      "properties": z.array(z.object({
        "id": z.string(),
        "name": z.string(),
        "location": z.string(),
        "type": z.string(),
        "pricePerNight": z.number(),
        "priceDisplay": z.string(),
        "tag": z.string(),
        "bedrooms": z.number(),
        "bathrooms": z.number(),
        "guests": z.number(),
        "rating": z.string(),
        "reviewCount": z.number(),
        "shortDescription": z.string(),
        "slot": z.string()
      }))
    }),
    property_detail: z.object({
      "the-dune-house": z.object({
        "id": z.string(),
        "name": z.string(),
        "location": z.string(),
        "type": z.string(),
        "tag": z.string(),
        "priceDisplay": z.string(),
        "rating": z.string(),
        "reviewCount": z.number(),
        "bedrooms": z.number(),
        "bathrooms": z.number(),
        "guests": z.number(),
        "description": z.string(),
        "amenities": z.array(z.string()),
        "highlights": z.array(z.string()),
        "heroSlot": z.string(),
        "gallerySlot1": z.string(),
        "gallerySlot2": z.string()
      })
    }),
    list_property: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "headline": z.string(),
        "subheadline": z.string()
      }),
      "benefits": z.array(z.object({
        "id": z.string(),
        "title": z.string(),
        "description": z.string()
      })),
      "form": z.object({
        "heading": z.string(),
        "subheading": z.string(),
        "ownerSection": z.string(),
        "propertySection": z.string(),
        "submitText": z.string()
      })
    }),
    about: z.object({
      "hero": z.object({
        "eyebrow": z.string(),
        "headline": z.string(),
        "subheadline": z.string()
      }),
      "story": z.object({
        "heading": z.string(),
        "paragraphs": z.array(z.string())
      }),
      "values": z.array(z.object({
        "id": z.string(),
        "title": z.string(),
        "description": z.string()
      })),
      "stats": z.array(z.object({
        "id": z.string(),
        "value": z.string(),
        "label": z.string()
      })),
      "team": z.array(z.object({
        "id": z.string(),
        "name": z.string(),
        "role": z.string(),
        "initials": z.string(),
        "bio": z.string()
      })),
      "cta": z.object({
        "headline": z.string(),
        "subheadline": z.string(),
        "primaryText": z.string(),
        "primaryHref": z.string(),
        "secondaryText": z.string(),
        "secondaryHref": z.string()
      })
    })
  }
};
export type Schemas = typeof schemas;