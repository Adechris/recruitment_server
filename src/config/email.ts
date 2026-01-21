import nodemailer from 'nodemailer';

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail', // You can change this to your email provider
  auth: {
    user: process.env.EMAIL_USER || 'oladokunchris03@gmail.com',
    pass: process.env.EMAIL_PASS || 'gqrvguygvyugluuu'
  }
});

export const sendPasswordResetEmail = async (email: string, resetToken: string, userType: string) => {
  console.log('Attempting to send email to:', email);
  console.log('Using email config:', {
    user: process.env.EMAIL_USER || 'oladokunchris03@gmail.com',
    pass: process.env.EMAIL_PASS ? '[HIDDEN]' : 'gqrvguygvyugluuu'
  });

  const mailOptions = {
    from: process.env.EMAIL_USER || 'oladokunchris03@gmail.com',
    to: email,
    subject: 'Password Reset Request - Recruitment System',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p>Hello,</p>
        <p>You have requested to reset your password for the Recruitment System ${userType === 'admin' ? '(Admin Panel)' : '(Applicant Portal)'}.</p>
        <p>Your password reset code is:</p>
        <div style="background-color: #f5f5f5; padding: 20px; text-align: center; margin: 20px 0;">
          <h1 style="color: #2563eb; font-size: 32px; margin: 0; letter-spacing: 5px;">${resetToken}</h1>
        </div>
        <p>This code will expire in 15 minutes for security reasons.</p>
        <p>If you didn't request this password reset, please ignore this email.</p>
        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #666; font-size: 12px;">
          This is an automated message from the Recruitment System. Please do not reply to this email.
        </p>
      </div>
    `
  };

  try {
    console.log('Sending email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    return true;
  } catch (error) {
    console.error('Email sending error details:', error);
    return false;
  }
};