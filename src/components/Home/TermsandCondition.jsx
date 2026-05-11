import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const TermsConditions = () => {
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
        <h1>Terms &amp; Conditions</h1>
        <p>
          <strong>Effective Date:</strong> January 01, 2025
          <br />
          <strong>Last Updated:</strong> January 01, 2026
        </p>
        <p>
          By accessing or using Ghost, you agree to be bound by these Terms of
          Service. Please read them carefully. If you disagree with any part of
          these Terms, you may not access the platform.
        </p>

        <h2>1. Interpretation and Definitions</h2>

        <h3>1.1 Interpretation</h3>
        <p>
          Words with initial capital letters have meanings defined under the
          following conditions and shall have the same meaning regardless of
          whether they appear in singular or plural form.
        </p>

        <h3>1.2 Definitions</h3>
        <ul className="legal-list">
          <li>
            <strong>Company</strong> (referred to as "Ghost", "Ghostverse", "We", "Us", or "Our") refers to Ghost Labs Private
            Limited (Ghostverse), Hyderabad, Telangana.
          </li>
          <li>
            <strong>Platform</strong> refers to Ghost, Ghost Pro, Ghost Print,
            Ghost APIs, and associated websites and services, accessible from{" "}
            <a href="https://ghostverse.ai" target="_blank" rel="noopener noreferrer">
              https://ghostverse.ai
            </a>.
          </li>
          <li>
            <strong>User</strong> refers to any individual who accesses or uses
            the Platform.
          </li>
          <li>
            <strong>Content</strong> refers to uploaded images, story prompts,
            generated narratives, illustrations, and any other material created
            or processed through the Platform.
          </li>
        </ul>

        <h2>2. Eligibility</h2>
        <p>
          You must be at least 18 years old to create a Ghost account and use the
          Platform. By using Ghost, you represent that you meet this requirement.
          The Company does not permit those under 18 to use the Platform
          independently.
        </p>

        <h2>3. Account Responsibility</h2>
        <p>You are responsible for:</p>
        <ul className="legal-list">
          <li>Maintaining the confidentiality of your account credentials</li>
          <li>All activity that occurs under your account</li>
          <li>
            Ensuring you have the necessary rights to upload and use any content
            submitted to the Platform
          </li>
        </ul>

        <h2>4. Acceptable Use</h2>
        <p>You agree not to:</p>
        <ul className="legal-list">
          <li>Upload content for which you do not hold the necessary rights</li>
          <li>Use Ghost for any illegal or unauthorized purpose</li>
          <li>Attempt to reverse engineer any part of the Platform</li>
          <li>Abuse, scrape, or harvest platform data</li>
          <li>
            Create, distribute, or facilitate illegal content, harassment,
            deepfakes, identity impersonation, or copyright infringement
          </li>
          <li>
            Use the Platform in any way that damages, disables, or impairs its
            functionality or availability
          </li>
        </ul>

        <h2>5. Content Ownership</h2>
        <p>
          You retain ownership of your uploaded materials and the personalized
          stories generated through your use of the Platform. By using Ghost, you
          grant us a limited license to process your content solely for the
          purpose of providing the service to you.
        </p>
        <p>
          Ghost retains ownership of the Platform architecture, narrative
          intelligence systems, branding, and all proprietary infrastructure.
        </p>

        <h2>6. Character Memory Feature</h2>
        <p>
          If you enable the Character Memory feature, Ghost may retain derived
          mathematical representations ("embeddings") of your uploaded images to
          maintain character consistency across projects. You may delete these
          representations at any time. Ghost does not use character embeddings to
          train public or shared AI models.
        </p>
        <p>
          The Ghost Pro Character Memory Vault, if activated, retains embeddings
          for cross-project continuity and requires your explicit opt-in. You
          may disable and delete stored character memory at any time via your
          account settings.
        </p>

        <h2>7. AI Disclaimer</h2>
        <p>
          Ghost provides AI-assisted creative content. AI outputs are
          probabilistic and may contain inaccuracies, unintended biases, or
          stylistic inconsistencies. We do not guarantee factual accuracy of any
          generated content. You are responsible for reviewing and approving all
          outputs before printing, publishing, or sharing. Ghost does not make
          legally binding automated decisions about users.
        </p>

        <h2>8. Payments & Refunds</h2>
        <p>
          All payments are subject to the pricing and policies displayed at the
          time of purchase. Printed products may not be refundable once
          production has begun. Please review your order carefully before
          confirming.
        </p>

        <h2>9. Intellectual Property</h2>
        <p>
          Unless otherwise stated, Ghost and/or its licensors own all intellectual
          property rights in the Platform and its content. You are granted a
          limited, non-exclusive license to use the Platform subject to these
          Terms. You may not republish, sell, sublicense, or otherwise
          commercialize any Platform material without our express written consent.
        </p>

        <h2>10. No Warranties</h2>
        <p>
          The Platform is provided "as is" and "as available," without warranties
          of any kind, express or implied. Ghost makes no representations
          regarding the accuracy, reliability, or completeness of any content
          generated through the Platform.
        </p>

        <h2>11. Limitation of Liability</h2>
        <p>
          Ghost shall not be liable for any indirect, incidental, special,
          consequential, or punitive damages arising from your use of the
          Platform. Our total liability to you shall not exceed the amounts paid
          by you to Ghost in the twelve (12) months preceding the claim.
        </p>

        <h2>12. Severability</h2>
        <p>
          If any provision of these Terms is found to be unenforceable or invalid
          under applicable law, that provision shall be modified to the minimum
          extent necessary, or severed if modification is not possible, without
          affecting the enforceability of the remaining provisions.
        </p>

        <h2>13. Modifications to Terms</h2>
        <p>
          Ghost may update these Terms periodically. We will notify you of
          material changes by posting the revised Terms on this page and updating
          the "Last Updated" date. Continued use of the Platform following any
          changes constitutes your acceptance of the revised Terms.
        </p>

        <h2>14. Governing Law &amp; Jurisdiction</h2>
        <p>
          These Terms are governed by and construed in accordance with the laws
          of India. Any disputes arising under or in connection with these Terms
          shall be subject to the exclusive jurisdiction of the courts of
          Hyderabad, Telangana.
        </p>

        <h2>15. Contact Us</h2>
        <p>
          If you have any questions about these Terms &amp; Conditions, please
          contact us:
        </p>
        <p>
          <strong>Ghost Labs LLP (Ghostverse)</strong>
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

export default TermsConditions;