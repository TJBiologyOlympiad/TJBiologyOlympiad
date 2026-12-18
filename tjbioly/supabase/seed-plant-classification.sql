-- Run after schema.sql. Safe to rerun: an existing set with the same topic is left intact.
with created_week as (
  insert into "POTWWeek" ("topic", "description", "published", "createdById")
  select 'Plant classification + reproduction', 'Practice questions on plant classification, reproduction, and growth', true,
    (select "id" from "User" where "username" = '2028efeldman' limit 1)
  where not exists (select 1 from "POTWWeek" where "topic" = 'Plant classification + reproduction')
  returning "id"
)
insert into "POTWProblem" ("weekId", "prompt", "choices", "correctIndex", "orderIndex")
select created_week."id", questions.prompt, questions.choices::jsonb, questions.correct_index, questions.order_index
from created_week
cross join (values
  (0, 'Which of the following best describes how mosses reproduce?', '["The antheridium produces male gametes, and the archegonium produces eggs that migrate from the venter to the neck for fertilization.", "The archegonium produces male gametes, and the antheridium produces and houses eggs in the venter.", "The antheridium produces male gametes through meiosis, and the archegonium produces female gametes through mitosis.", "The antheridium produces male gametes, and the archegonium produces and houses eggs in the venter."]', 3),
  (1, 'Which of the following is a bryophyte?', '["Whisk fern", "Clubmoss", "Horsetail", "Hornworts"]', 3),
  (2, 'What is the immediate product of meiosis in the life cycle of a fern?', '["Sperm", "Zygotes", "Gametophytes", "Spores"]', 3),
  (3, 'A seedling begins growing before its photosynthetic leaves develop. What is its primary energy source?', '["Minerals absorbed from soil", "Stored compounds in the seed", "Atmospheric oxygen alone", "Water absorbed through imbibition"]', 1),
  (4, 'Lauren damages a region of a moss sporophyte. The sporophyte remains attached to the gametophyte and continues to receive nutrients, but it can no longer produce haploid reproductive cells. Which structure was most likely damaged?', '["The foot, which allows for nutrient transfer from the gametophyte.", "The seta, which supports the spore-producing structure.", "The capsule, which contains diploid cells that undergo meiosis.", "The calyptra, which consists of haploid maternal tissue."]', 2),
  (5, 'Yanling is on a walk and sees a fern and a moss. Which is NOT a valid distinction between moss and fern?', '["In mosses, sporophytes are nutritionally dependent on gametophytes. In ferns, sporophytes are nutritionally independent of gametophytes throughout their entire development.", "In mosses, the gametophyte is the dominant generation, whereas in ferns, the sporophyte is the dominant generation.", "In mosses, the gametophyte possesses rhizoids rather than true roots, whereas fern sporophytes possess true roots containing vascular tissue.", "In mosses, spores are produced within a capsule, whereas in many ferns, sporangia are grouped into sori on the undersides of fronds."]', 0),
  (6, 'Which of the following represents an evolutionary advantage of seeds over spores?', '["Seeds contain stored nutrients.", "Seeds increase dispersal efficiency by requiring less maternal investment per reproductive propagule.", "Seeds allow the developing gametophyte to obtain nutrients directly from the environment rather than from the parental sporophyte.", "Seeds increase genetic diversity by incorporating meiotic recombination during embryonic development."]', 0),
  (7, 'Yenna is studying pollen development in angiosperms. She records the following statements in her notebook:

I. Within the anther, microsporangia directly produce haploid male gametophytes through meiosis.

II. The male gametophyte contains a tube cell that forms the pollen tube, allowing the generative cell to deliver sperm cells to the ovule.

III. The generative cell undergoes meiosis to produce two haploid sperm cells.

How many of the statements in Yenna''s notebook are correct?', '["0", "1", "2", "3"]', 1),
  (8, 'What''s the first embryonic root called?', '["Radicle", "Cotyledon", "Epicotyl", "Plumule"]', 0),
  (9, 'Yanling makes the following observations of different plants. Which of the following observations provides evidence of primary rather than secondary growth in a woody angiosperm?', '["An increase in the number of xylem cell layers between the vascular cambium and the pith.", "An increase in the distance between the two youngest nodes of a developing shoot due to cell division and elongation.", "The replacement of the epidermis with protective, suberin-containing cells as the stem matures.", "An increase in stem diameter accompanied by the production of new phloem cells external to the vascular cambium."]', 1),
  (10, 'How does the vascular cambium in dicots differ from that in monocots?', '["In monocots, vascular cambium forms a continuous ring, but in dicots, it is scattered throughout the stem.", "In monocots, vascular cambium produces only secondary phloem, but in dicots, it produces both secondary xylem and phloem.", "In most monocots, vascular cambium is absent, but in typical dicots, it can form a continuous ring, allowing secondary xylem to accumulate and form wood.", "In monocots, vascular cambium produces xylem outward, but in dicots, it produces xylem inward."]', 2),
  (11, 'How many of the following statements are correct?

I. Eudicots often have fibrous root systems.
II. Eudicot flowers often appear in multiples of six or seven.
III. Monocot flowers appear in multiples of three.', '["0", "1", "2", "3"]', 1),
  (12, 'An angiosperm has 20 chromosomes in its leaf cells. What is the typical chromosome number of the endosperm?', '["10", "20", "30", "40"]', 2)
) as questions(order_index, prompt, choices, correct_index);
