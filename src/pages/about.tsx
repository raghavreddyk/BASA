import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { about } from 'virtual:content';

export default function AboutPage() {
  return (
    <>
      <Helmet>
        <title>About BASA — Verified short stays in Bengaluru</title>
        <meta name="description" content="BASA connects guests who need a clean, safe bed in Bengaluru for 1 night or more with verified PG and co-living hosts. No broker, no deposit drama." />
        <meta property="og:title" content="About BASA — Verified short stays in Bengaluru" />
        <meta property="og:description" content="Built for people who just need a clean place to sleep in Bengaluru." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* Hero */}
        <section className="bg-primary py-24 px-6">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="max-w-2xl"
            >
              <p className="text-primary-foreground/60 text-xs uppercase tracking-widest mb-4">{about.hero.eyebrow}</p>
              <h1
                className="text-5xl md:text-6xl font-semibold text-primary-foreground leading-tight mb-5"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {about.hero.headline}
              </h1>
              <p className="text-primary-foreground/75 text-lg leading-relaxed">{about.hero.subheadline}</p>
            </motion.div>
          </div>
        </section>

        {/* Stats strip */}
        <section className="bg-foreground py-12 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {about.stats.map((stat, i) => (
                <motion.div
                  key={stat.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08, ease: 'easeOut' }}
                  className="text-center"
                >
                  <p
                    className="text-4xl font-semibold text-primary-foreground mb-1"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {stat.value}
                  </p>
                  <p className="text-sm text-primary-foreground/60 uppercase tracking-widest">{stat.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Story */}
        <section className="py-24 px-6 bg-background">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              >
                <p className="text-xs uppercase tracking-widest text-primary mb-4">Background</p>
                <h2
                  className="text-4xl md:text-5xl font-semibold text-foreground leading-tight mb-8"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  {about.story.heading}
                </h2>
                <div className="flex flex-col gap-5">
                  {about.story.paragraphs.map((para, i) => (
                    <p key={i} className="text-muted-foreground leading-relaxed">{para}</p>
                  ))}
                </div>
              </motion.div>

              {/* Values */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
                className="flex flex-col gap-6"
              >
                {about.values.map((val, i) => (
                  <motion.div
                    key={val.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.08, ease: 'easeOut' }}
                    className="border-l-2 border-primary pl-5"
                  >
                    <h3
                      className="text-lg font-semibold text-foreground mb-1"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {val.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{val.description}</p>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="py-24 px-6 bg-muted border-t border-border">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="text-center mb-14"
            >
              <p className="text-xs uppercase tracking-widest text-primary mb-3">The People</p>
              <h2
                className="text-4xl font-semibold text-foreground"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                Who We Are
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {about.team.map((member, i) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1, ease: 'easeOut' }}
                  className="bg-card border border-border rounded-sm p-7"
                >
                  {/* Initials avatar */}
                  <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center mb-5">
                    <span
                      className="text-xl font-semibold text-primary-foreground"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {member.name.split(' ').map((n) => n[0]).join('')}
                    </span>
                  </div>
                  <h3
                    className="text-xl font-semibold text-foreground mb-0.5"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {member.name}
                  </h3>
                  <p className="text-xs uppercase tracking-widest text-primary mb-4">{member.role}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{member.bio}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 px-6 bg-primary">
          <div className="max-w-3xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            >
              <h2
                className="text-4xl md:text-5xl font-semibold text-primary-foreground mb-4"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {about.cta.headline}
              </h2>
              <p className="text-primary-foreground/75 text-base mb-10">{about.cta.subheadline}</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to="/properties"
                  className="px-8 py-3.5 bg-primary-foreground text-primary text-sm font-medium rounded-sm hover:bg-primary-foreground/90 transition-colors"
                >
                  {about.cta.primaryText}
                </Link>
                <Link
                  to="/list-your-property"
                  className="px-8 py-3.5 border border-primary-foreground/40 text-primary-foreground text-sm font-medium rounded-sm hover:bg-primary-foreground/10 transition-colors"
                >
                  {about.cta.secondaryText}
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>
    </>
  );
}
