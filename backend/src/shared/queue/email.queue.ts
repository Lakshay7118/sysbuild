import amqp from 'amqplib';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { logger } from '../utils/logger';
import {
  generateWelcomeEmailHtml,
  generateDeclinedEmailHtml,
  generateEmployeeCredentialsEmailHtml,
  WelcomeEmailPayload,
  DeclinedEmailPayload,
  EmployeeCredentialsEmailPayload,
} from './email.template';

dotenv.config();

export const QUEUE_NAME = 'tenant-email-queue';

export type JobType = 'WELCOME_EMAIL' | 'DECLINED_EMAIL' | 'EMPLOYEE_CREDENTIALS_EMAIL';

export interface EmailJob {
  id: string;
  type: JobType;
  payload: WelcomeEmailPayload | DeclinedEmailPayload | EmployeeCredentialsEmailPayload;
  createdAt: string;
  retries: number;
  status: 'PENDING' | 'SENT' | 'FAILED';
  error?: string;
}

// Nodemailer SMTP Transporter Factory
function getSmtpTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  });
}

class EmailQueueService {
  private connection: any = null;
  private channel: any = null;
  private isRabbitMqAvailable: boolean = false;
  private inMemoryQueue: EmailJob[] = [];

  constructor() {
    this.initRabbitMQ();
  }

  private async initRabbitMQ() {
    const rabbitMqUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    try {
      this.connection = await amqp.connect(rabbitMqUrl);
      this.channel = await this.connection.createChannel();
      await this.channel.assertQueue(QUEUE_NAME, { durable: true });
      this.isRabbitMqAvailable = true;
      logger.info({ queue: QUEUE_NAME, url: rabbitMqUrl }, '🐰 RabbitMQ Email Queue Connected Successfully');
      this.consumeRabbitMQJobs();
    } catch (err: any) {
      this.isRabbitMqAvailable = false;
      logger.info(
        { queue: QUEUE_NAME, message: err.message },
        'ℹ️ RabbitMQ broker not reachable locally. Defaulting to Asynchronous Background Job Worker.'
      );
    }
  }

  // Publish job to RabbitMQ queue or async background worker (Non-blocking)
  public publishJob(type: JobType, payload: WelcomeEmailPayload | DeclinedEmailPayload | EmployeeCredentialsEmailPayload): string {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const job: EmailJob = {
      id: jobId,
      type,
      payload,
      createdAt: new Date().toISOString(),
      retries: 0,
      status: 'PENDING',
    };

    if (this.isRabbitMqAvailable && this.channel) {
      try {
        const messageBuffer = Buffer.from(JSON.stringify(job));
        this.channel.sendToQueue(QUEUE_NAME, messageBuffer, { persistent: true });
        logger.info({ jobId, type, recipient: payload.email }, '📬 Published Email Job to RabbitMQ Queue');
        return jobId;
      } catch (err: any) {
        logger.error({ jobId, err: err.message }, 'Failed publishing to RabbitMQ, falling back to background worker');
      }
    }

    // Fallback to asynchronous non-blocking background queue
    this.inMemoryQueue.push(job);
    logger.info({ jobId, type, recipient: payload.email }, '📬 Enqueued Email Job in Background Worker');
    setImmediate(() => this.processInMemoryQueue());
    return jobId;
  }

  private async consumeRabbitMQJobs() {
    if (!this.channel) return;
    this.channel.consume(QUEUE_NAME, async (msg: any) => {
      if (msg !== null) {
        try {
          const job: EmailJob = JSON.parse(msg.content.toString());
          await this.processJob(job);
          this.channel.ack(msg);
        } catch (err: any) {
          logger.error({ err: err.message }, 'Error processing RabbitMQ job');
          this.channel.nack(msg, false, true); // Requeue job for retry
        }
      }
    });
  }

  private async processInMemoryQueue() {
    while (this.inMemoryQueue.length > 0) {
      const job = this.inMemoryQueue.shift();
      if (job) {
        await this.processJob(job);
      }
    }
  }

  private async processJob(job: EmailJob) {
    try {
      let html = '';
      let subject = '';

      if (job.type === 'WELCOME_EMAIL') {
        const welcomePayload = job.payload as WelcomeEmailPayload;
        html = generateWelcomeEmailHtml(welcomePayload);
        subject = `Welcome to BuildFlow ERP - ${welcomePayload.companyName} Approved!`;
      } else if (job.type === 'DECLINED_EMAIL') {
        const declinedPayload = job.payload as DeclinedEmailPayload;
        html = generateDeclinedEmailHtml(declinedPayload);
        subject = `BuildFlow ERP Enquiry Status - ${declinedPayload.companyName}`;
      } else if (job.type === 'EMPLOYEE_CREDENTIALS_EMAIL') {
        const credentialsPayload = job.payload as EmployeeCredentialsEmailPayload;
        html = generateEmployeeCredentialsEmailHtml(credentialsPayload);
        subject = `Your BuildFlow ERP login credentials - ${credentialsPayload.companyName}`;
      }

      const mailOptions = {
        from: process.env.SMTP_FROM || 'BuildFlow ERP <jangidlucky444@gmail.com>',
        to: job.payload.email,
        subject,
        html,
      };

      const info = await getSmtpTransporter().sendMail(mailOptions);
      job.status = 'SENT';

      logger.info(
        {
          jobId: job.id,
          recipient: job.payload.email,
          company: job.payload.companyName,
          messageId: info.messageId,
          response: info.response,
        },
        '✉️ [REAL EMAIL WORKER] SMTP Email Delivered Successfully to Recipient'
      );
    } catch (err: any) {
      job.status = 'FAILED';
      job.error = err.message;
      logger.error({ jobId: job.id, recipient: job.payload.email, error: err.message }, '❌ SMTP Email Worker Delivery Failed');
    }
  }
}

export const emailQueueService = new EmailQueueService();

