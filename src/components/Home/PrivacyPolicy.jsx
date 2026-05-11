import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-black">
      {/* SIMPLE NAVBAR - SOLID BLACK */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-white logoFont hover:text-polishedPurple transition-colors">
            Ghostverse.ai
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 text-white/70 hover:text-polishedPurple transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Back to Home</span>
          </Link>
        </div>
      </nav>

      {/* CONTENT */}
      <div className="legal-page pt-24 text-ghostWhite">
        <h1>Privacy Policy</h1>
        <p>
          <strong>Effective Date:</strong> January 01, 2025
          <br />
          <strong>Last Updated:</strong> January 01, 2026
          <br />
          <strong>Operated by:</strong> Ghost Labs Private Limited
        </p>

        <h2>1. Introduction</h2>
        <p>
          Ghost ("Ghost", "we", "us", "our") is an AI-powered storytelling and
          creative platform that enables users to create personalized digital and
          printed books, stories, and visual narratives.
        </p>
        <p>This Privacy Policy explains how we collect, process, store, protect,
          and retain personal data when you use Ghost (core platform), Ghost Pro,
          Ghost Print, Ghost APIs, and associated websites and services.
        </p>
        <p>This Policy is designed to align with the EU General Data Protection
          Regulation (GDPR), UK GDPR, India Digital Personal Data Protection Act
          2023 (DPDP), California Consumer Privacy Act (CCPA/CPRA), and emerging
          AI regulatory standards.
        </p>

        <h2>2. Categories of Data We Collect</h2>

        <h3>2.1 Information You Provide</h3>
        <p>
          We collect information you provide directly, including your name, email
          address, phone number, billing information, uploaded images, story
          prompts and inputs, personal narratives and memories, dedications and
          customization details, and communications with support.
        </p>

        <h3>2.2 Automatically Collected Information</h3>
        <p>
          When you use our platform, we automatically collect certain data such
          as your IP address, device and browser information, usage activity
          logs, session metadata, and cookies and analytics data.
        </p>

        <h3>2.3 Creative & Story Content</h3>
        <p>
          Ghost processes deeply personal and emotional content including
          photographs, character names, memories, narrative descriptions, and
          AI-generated illustrations. We treat this content with the highest
          level of care and privacy.
        </p>

        <h2>3. Purpose of Processing</h2>
        <p>We process personal data to:</p>
        <ul className="legal-list">
          <li>Generate personalized stories and illustrations</li>
          <li>Maintain character consistency within your projects</li>
          <li>Enable optional cross-project character continuity</li>
          <li>Process payments and provide print fulfillment</li>
          <li>Improve platform stability and safety</li>
          <li>Detect misuse or fraud</li>
          <li>Provide customer support</li>
          <li>Comply with legal obligations</li>
        </ul>

        <h2>4. AI Processing & Character Consistency</h2>
        <p>
          Ghost uses artificial intelligence systems to generate narrative and
          visual outputs. To maintain character consistency, Ghost may extract
          visual features from uploaded images, create derived mathematical
          representations ("embeddings"), and use those representations to guide
          image generation. These representations are used solely within your
          account.
        </p>
        <p>Ghost does <strong>not</strong>:</p>
        <ul className="legal-list">
          <li>Use uploaded images for facial recognition</li>
          <li>Perform biometric identification</li>
          <li>Sell or share your uploaded images</li>
          <li>Use your images to train public AI models without your explicit consent</li>
        </ul>

        <h2>5. Character Memory & Derived Representations</h2>
        <p>
          Ghost may create and store derived visual representations ("embeddings")
          of uploaded images to enable character consistency. Upon completion of
          a project, you may choose to delete uploaded photos while retaining
          character continuity, delete both uploaded photos and character memory,
          or retain both for future editing.
        </p>
        <p>
          Derived representations are mathematical feature vectors that cannot
          reasonably be reconstructed into the original photograph. They are
          linked only to your account, are not shared across users, and are not
          used to train shared or public AI models. You may delete your character
          memory at any time.
        </p>

        <h2>6. Ghost Pro – Character Memory Vault</h2>
        <p>
          Ghost Pro offers a premium "Character Memory Vault" feature. If
          enabled, derived character embeddings are retained for cross-project
          continuity, character traits and style metadata may be stored, and
          version history of characters may be maintained. No global model
          weights are updated using your images, and all data remains
          account-scoped and private.
        </p>
        <p>
          Activation of the Character Memory Vault requires explicit user action.
          You may disable and delete stored character memory at any time.
        </p>

        <h2>7. AI Model Training Transparency</h2>
        <p>
          Ghost may use licensed foundation models, proprietary prompt and
          narrative logic layers, and internal orchestration systems. Your
          uploaded images and personal story content are <strong>not</strong> used
          to train shared public models without your explicit opt-in consent.
          Ghost does not merge user embeddings across accounts.
        </p>

        <h2>8. Data Retention</h2>
        <p>
          We retain your data for as long as your account remains active, as
          needed to provide services, and as required by law. You may request
          deletion of your account data, uploaded images, derived embeddings, and
          generated content at any time. Deletion requests are processed within a
          reasonable timeframe, including removal from active systems and
          scheduled backups.
        </p>

        <h2>9. Security Measures</h2>
        <p>
          Ghost implements encryption in transit (TLS 1.2+), encryption at rest,
          role-based access controls, audit logging, secure infrastructure
          hosting, and monitoring and incident response protocols. While no
          digital system is completely secure, we follow industry best practices
          to protect your data.
        </p>

        <h2>10. International Data Transfers</h2>
        <p>
          If data is transferred internationally, we implement Standard
          Contractual Clauses (SCCs), adequacy decisions where applicable, and
          appropriate technical and organizational safeguards to ensure your data
          remains protected.
        </p>

        <h2>11. Your Rights</h2>
        <p>
          Depending on your jurisdiction, you may have the right to access your
          data, correct inaccuracies, request deletion, restrict or object to
          processing, withdraw consent, request data portability, and file a
          complaint with supervisory authorities.
        </p>
        <p>
          For users in India under the DPDP Act 2023, please contact our
          Grievance Officer at{" "}
          <a href="mailto:legal@ghostverse.ai">legal@ghostverse.ai</a>.
        </p>

        <h2>12. Children's Privacy</h2>
        <p>
          Ghost accounts must be created by adults (18+). If stories are created
          for children, the adult account holder is responsible for consent and
          data accuracy.
        </p>

        <h2>13. Sub-Processors</h2>
        <p>
          Ghost may use third-party providers for cloud infrastructure, payment
          processing, print fulfillment, and analytics. A full sub-processor list
          is available upon request.
        </p>

        <h2>14. Changes to This Privacy Policy</h2>
        <p>
          We may update this Privacy Policy periodically. We will notify you of
          any changes by posting the revised Policy on this page and updating the
          "Last Updated" date. Continued use of the platform constitutes
          acceptance of the revised policy.
        </p>

        <h2>15. Contact Us</h2>
        <p>
          If you have any questions about this Privacy Policy or our data
          practices, please contact us:
        </p>
        <p>
          <strong>GhostLabs LLP(Ghostverse )</strong>
          <br />
          Hyderabad, Telangana
          <br />
          Email:{" "}
          <a href="mailto:legal@ghostverse.ai">legal@ghostverse.ai</a>
          <br />
          Phone: <a href="tel:+917386684771">+91 73866 84771</a>
        </p>
      </div>
    </div>
  );
};

export default PrivacyPolicy;