import React from "react";
import "./About.css";

const About = () => {
  return (
    <div className="about-page">
      <h1>📘 About Green Books</h1>

      <p>
        Green Books Techoversity is an open knowledge platform built to democratize access to
        university-level learning materials. Whether you're a student, lecturer,
        or lifelong learner, we believe educational content should be openly
        available and preserved for future generations.
      </p>

      <h1>🎙️ Studio for Lecturers</h1>
      <p>
        We’ve built a Studio where lecturers can record video or audio
        explanations of course content, enriched with document previews. These
        lectures are uploaded to the Green Books library, allowing students to
        learn remotely on demand. It’s our effort to bridge access gaps in
        higher education.
      </p>

      <h1>✍️ Blog Writing for Everyone</h1>
      <p>
        Users can also write blog posts — reflecting on academic topics,
        sharing research insights, or expressing unique perspectives. It's a
        creative space to promote critical thinking and contribute to public
        discourse on education, science, society, and more.
      </p>

      <h1>🤖 Leveraging AI to Enhance Learning</h1>
      <p>
        Our platform integrates AI to summarize documents, review blog posts,
        and provide digestible explanations tailored to individual learners.
        These tools are designed to help students quickly grasp complex
        material, while supporting educators in delivering clearer content.
      </p>

      <p style={{ marginTop: "24px" }}>
        Join us as we reshape how university-level content is shared, learned,
        and preserved.
      </p>
    </div>
  );
};

export default About;
