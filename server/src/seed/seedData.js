import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Runbook } from '../models/Runbook.js';
import { Incident } from '../models/Incident.js';
import { slugify } from '../utils/strings.js';

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000);
}

export async function seedDatabase({ skipIfPopulated = false } = {}) {
  if (skipIfPopulated) {
    const existingUsers = await User.countDocuments();
    const existingServices = await Service.countDocuments();
    if (existingUsers > 0 && existingServices > 0) {
      return { seeded: false };
    }
  }

  const demoPasswordHash = await bcrypt.hash('DemoPass123!', 10);

  let demoUser = await User.findOne({ email: 'demo@opspulse.dev' });
  if (!demoUser) {
    demoUser = await User.create({
      name: 'Aditya Yande',
      email: 'demo@opspulse.dev',
      passwordHash: demoPasswordHash,
      role: 'lead',
      title: 'Platform SRE Lead',
    });
  }

  let secondaryUser = await User.findOne({ email: 'maya@opspulse.dev' });
  if (!secondaryUser) {
    secondaryUser = await User.create({
      name: 'Maya Kapoor',
      email: 'maya@opspulse.dev',
      passwordHash: demoPasswordHash,
      role: 'engineer',
      title: 'Cloud Infrastructure Engineer',
    });
  }

  const serviceDefinitions = [
    {
      name: 'API Gateway',
      environment: 'production',
      status: 'degraded',
      owner: 'Core Platform',
      version: 'v3.14.2',
      repoUrl: 'https://github.com/example/api-gateway',
      description: 'Edge reverse proxy handling TLS termination, rate limiting, and JWT routing.',
    },
    {
      name: 'Auth Service',
      environment: 'production',
      status: 'operational',
      owner: 'Identity Team',
      version: 'v2.9.0',
      repoUrl: 'https://github.com/example/auth-service',
      description: 'OAuth2/OIDC token issuer, RBAC policies, and session revocation store.',
    },
    {
      name: 'Billing Worker',
      environment: 'production',
      status: 'operational',
      owner: 'FinOps Squad',
      version: 'v1.22.5',
      repoUrl: 'https://github.com/example/billing-worker',
      description: 'Asynchronous usage metering and invoice reconciliation queue processor.',
    },
    {
      name: 'Kubernetes Ingress',
      environment: 'production',
      status: 'operational',
      owner: 'Cloud Infra',
      version: 'v1.11.1',
      repoUrl: 'https://github.com/example/k8s-ingress-config',
      description: 'Cluster ingress controller managing canary traffic splits and cert-manager TLS.',
    },
    {
      name: 'Telemetry Ingestor',
      environment: 'staging',
      status: 'maintenance',
      owner: 'Observability',
      version: 'v4.0.0-rc2',
      repoUrl: 'https://github.com/example/telemetry-ingestor',
      description: 'OpenTelemetry collector pipeline forwarding metrics and traces to storage.',
    },
    {
      name: 'Primary MongoDB Cluster',
      environment: 'production',
      status: 'operational',
      owner: 'Data Platform',
      version: 'v7.0.14',
      repoUrl: 'https://github.com/example/mongo-ops',
      description: 'Three-node replica set serving transactional workloads across two AZs.',
    },
  ];

  const services = [];
  for (const def of serviceDefinitions) {
    const slug = slugify(def.name);
    let doc = await Service.findOne({ slug });
    if (!doc) {
      doc = await Service.create({ ...def, slug, createdBy: demoUser._id });
    }
    services.push(doc);
  }

  const byName = Object.fromEntries(services.map((s) => [s.name, s]));

  const runbookDefinitions = [
    {
      title: 'API Gateway 5xx Spike Triage',
      category: 'availability',
      service: byName['API Gateway']._id,
      summary:
        'Rapid diagnostic workflow for elevated 502/504 upstream errors or connection pool exhaustion at the edge proxy.',
      tags: ['5xx', 'nginx', 'edge', 'latency'],
      estimatedMinutes: 15,
      owner: 'Core Platform',
      steps: [
        {
          label: 'Confirm error rate slope and affected routes in Prometheus',
          command: 'curl -s "http://prom:9090/api/v1/query?query=rate(http_requests_total{status=~\"5..\"}[5m])"',
        },
        {
          label: 'Inspect recent gateway deployments and canary weight',
          command: 'kubectl rollout history deployment/api-gateway -n prod',
        },
        {
          label: 'Check upstream pod readiness and restart loops',
          command: 'kubectl get pods -n prod -l app=api-gateway -o wide',
        },
        {
          label: 'Roll back last release if error budget burn exceeds 5%',
          command: 'kubectl rollout undo deployment/api-gateway -n prod',
        },
      ],
    },
    {
      title: 'MongoDB Replication Lag Recovery',
      category: 'database',
      service: byName['Primary MongoDB Cluster']._id,
      summary:
        'Checklist to diagnose secondary oplog lag, identify long-running collection scans, and restore replica sync.',
      tags: ['mongodb', 'replica-set', 'oplog'],
      estimatedMinutes: 25,
      owner: 'Data Platform',
      steps: [
        {
          label: 'Check replica set health and lag seconds',
          command: 'mongosh --eval "rs.printSecondaryReplicationInfo()"',
        },
        {
          label: 'Identify active queries running longer than 10 seconds',
          command: 'mongosh --eval "db.currentOp({active: true, secs_running: {\\$gt: 10}})"',
        },
        {
          label: 'Verify disk IOPS and free space on secondary volumes',
          command: 'df -h /data/db && iostat -x 1 3',
        },
      ],
    },
    {
      title: 'TLS Certificate Renewal Failure',
      category: 'security',
      service: byName['Kubernetes Ingress']._id,
      summary:
        'Troubleshoot ACME HTTP-01/DNS-01 challenge failures and force certificate re-issuance before expiry.',
      tags: ['tls', 'cert-manager', 'ingress'],
      estimatedMinutes: 20,
      owner: 'Cloud Infra',
      steps: [
        {
          label: 'List certificates not in Ready state',
          command: 'kubectl get certificates -A | grep -v True',
        },
        {
          label: 'Inspect cert-manager challenge events for rate limits or DNS mismatch',
          command: 'kubectl describe order -n prod',
        },
        {
          label: 'Confirm ingress secret rotation after successful issuance',
          command: 'kubectl get secret api-tls-cert -n prod -o jsonpath="{.metadata.annotations}"',
        },
      ],
    },
    {
      title: 'Bad Canary Rollout Abort & Revert',
      category: 'deployment',
      service: byName['Billing Worker']._id,
      summary:
        'Standard procedure to halt canary promotion, drain dead-letter queues safely, and notify stakeholders.',
      tags: ['deploy', 'canary', 'rollback'],
      estimatedMinutes: 10,
      owner: 'FinOps Squad',
      steps: [
        {
          label: 'Freeze automated CD pipeline promotion',
          command: 'kubectl patch rollout billing-worker -n prod --type=merge -p "{\\"spec\\":{\\"paused\\":true}}"',
        },
        {
          label: 'Revert traffic weight to stable baseline',
          command: 'kubectl rollout undo deployment/billing-worker -n prod',
        },
        {
          label: 'Verify DLQ depth stabilizes over 5 minutes',
          command: 'curl -s http://localhost:5000/api/health',
        },
      ],
    },
  ];

  const runbooks = [];
  for (const def of runbookDefinitions) {
    let doc = await Runbook.findOne({ title: def.title });
    if (!doc) {
      doc = await Runbook.create({ ...def, createdBy: demoUser._id });
    }
    runbooks.push(doc);
  }

  const runbookByTitle = Object.fromEntries(runbooks.map((r) => [r.title, r]));

  const incidentDefinitions = [
    {
      key: 'INC-101',
      title: 'Elevated 504 timeouts on API Gateway checkout route',
      summary:
        'Synthetic probes detected 504 gateway timeouts jumping from 0.2% to 4.8% in ap-south-1 following the keep-alive tuning change.',
      severity: 'SEV-1',
      status: 'investigating',
      service: byName['API Gateway']._id,
      runbook: runbookByTitle['API Gateway 5xx Spike Triage']._id,
      assignee: 'Aditya Yande',
      reporter: demoUser._id,
      rootCause: 'Suspected idle keep-alive mismatch between ingress proxy and upstream Node server.',
      resolutionNotes: '',
      startedAt: minutesAgo(95),
      resolvedAt: null,
      timeline: [
        {
          type: 'created',
          message: 'Incident INC-101 opened (SEV-1) affecting API Gateway.',
          authorName: 'Aditya Yande',
          author: demoUser._id,
          createdAt: minutesAgo(95),
        },
        {
          type: 'status_change',
          message: 'Status changed from "open" to "investigating".',
          authorName: 'Aditya Yande',
          author: demoUser._id,
          createdAt: minutesAgo(82),
        },
        {
          type: 'comment',
          message: 'Isolated spikes to pods running v3.14.2. Comparing keepAliveTimeout headers with v3.14.1.',
          authorName: 'Maya Kapoor',
          author: secondaryUser._id,
          createdAt: minutesAgo(38),
        },
      ],
    },
    {
      key: 'INC-102',
      title: 'Secondary replica lag exceeded 45s during analytics export',
      summary:
        'Read-heavy nightly export triggered unindexed scans on the invoices collection, briefly pushing replication lag above alerting threshold.',
      severity: 'SEV-2',
      status: 'resolved',
      service: byName['Primary MongoDB Cluster']._id,
      runbook: runbookByTitle['MongoDB Replication Lag Recovery']._id,
      assignee: 'Maya Kapoor',
      reporter: secondaryUser._id,
      rootCause: 'Missing compound index on { status: 1, createdAt: -1 } for batch export cursor.',
      resolutionNotes: 'Created background index and capped export batch concurrency at 2 workers.',
      startedAt: hoursAgo(26),
      resolvedAt: hoursAgo(25.25),
      timeline: [
        {
          type: 'created',
          message: 'Incident INC-102 opened (SEV-2) affecting Primary MongoDB Cluster.',
          authorName: 'Maya Kapoor',
          author: secondaryUser._id,
          createdAt: hoursAgo(26),
        },
        {
          type: 'comment',
          message: 'Throttled nightly cron job; lag dropped from 48s to 9s.',
          authorName: 'Maya Kapoor',
          author: secondaryUser._id,
          createdAt: hoursAgo(25.6),
        },
        {
          type: 'status_change',
          message: 'Status changed from "mitigated" to "resolved".',
          authorName: 'Maya Kapoor',
          author: secondaryUser._id,
          createdAt: hoursAgo(25.25),
        },
      ],
    },
    {
      key: 'INC-103',
      title: 'Staging telemetry collector dropping OTLP trace spans',
      summary:
        'RC2 collector deployment hit memory limiter under synthetic load test, resulting in partial trace sampling on staging.',
      severity: 'SEV-3',
      status: 'mitigated',
      service: byName['Telemetry Ingestor']._id,
      runbook: null,
      assignee: 'Aditya Yande',
      reporter: demoUser._id,
      rootCause: 'Default 512Mi memory_limiter insufficient for burst batch size of 2048 spans.',
      resolutionNotes: 'Raised limit to 1Gi pending soak test verification.',
      startedAt: hoursAgo(7),
      resolvedAt: null,
      timeline: [
        {
          type: 'created',
          message: 'Incident INC-103 opened (SEV-3) affecting Telemetry Ingestor.',
          authorName: 'Aditya Yande',
          author: demoUser._id,
          createdAt: hoursAgo(7),
        },
        {
          type: 'status_change',
          message: 'Status changed from "investigating" to "mitigated".',
          authorName: 'Aditya Yande',
          author: demoUser._id,
          createdAt: hoursAgo(5.5),
        },
      ],
    },
    {
      key: 'INC-104',
      title: 'Canary billing worker retried duplicate webhook events',
      summary:
        'Non-idempotent handler in canary release processed retried Stripe events twice in a 12-minute window before rollback.',
      severity: 'SEV-2',
      status: 'resolved',
      service: byName['Billing Worker']._id,
      runbook: runbookByTitle['Bad Canary Rollout Abort & Revert']._id,
      assignee: 'Aditya Yande',
      reporter: demoUser._id,
      rootCause: 'Missing unique constraint check on externalEventId before inserting ledger entry.',
      resolutionNotes: 'Rolled back canary and added idempotency key index with regression test.',
      startedAt: hoursAgo(52),
      resolvedAt: hoursAgo(51.4),
      timeline: [
        {
          type: 'created',
          message: 'Incident INC-104 opened (SEV-2) affecting Billing Worker.',
          authorName: 'Aditya Yande',
          author: demoUser._id,
          createdAt: hoursAgo(52),
        },
        {
          type: 'status_change',
          message: 'Status changed from "open" to "resolved".',
          authorName: 'Aditya Yande',
          author: demoUser._id,
          createdAt: hoursAgo(51.4),
        },
      ],
    },
    {
      key: 'INC-105',
      title: 'Cert-manager HTTP-01 challenge warning on sandbox subdomain',
      summary:
        'Automated renewal for sandbox-api.internal emitted a warning because the temporary ingress rule lacked allow-list bypass.',
      severity: 'SEV-4',
      status: 'open',
      service: byName['Kubernetes Ingress']._id,
      runbook: runbookByTitle['TLS Certificate Renewal Failure']._id,
      assignee: 'Unassigned',
      reporter: secondaryUser._id,
      rootCause: '',
      resolutionNotes: '',
      startedAt: hoursAgo(3),
      resolvedAt: null,
      timeline: [
        {
          type: 'created',
          message: 'Incident INC-105 opened (SEV-4) affecting Kubernetes Ingress.',
          authorName: 'Maya Kapoor',
          author: secondaryUser._id,
          createdAt: hoursAgo(3),
        },
      ],
    },
    {
      key: 'INC-106',
      title: 'Brief JWKS cache miss burst after auth key rotation',
      summary:
        'Scheduled signing key rotation caused 18 seconds of elevated CPU on Auth Service while edge nodes refreshed public keys.',
      severity: 'SEV-3',
      status: 'resolved',
      service: byName['Auth Service']._id,
      runbook: null,
      assignee: 'Maya Kapoor',
      reporter: demoUser._id,
      rootCause: 'Simultaneous cache expiry across all gateway replicas (no jitter applied).',
      resolutionNotes: 'Added random +/-15% TTL jitter to JWKS fetcher.',
      startedAt: hoursAgo(96),
      resolvedAt: hoursAgo(95.6),
      timeline: [
        {
          type: 'created',
          message: 'Incident INC-106 opened (SEV-3) affecting Auth Service.',
          authorName: 'Aditya Yande',
          author: demoUser._id,
          createdAt: hoursAgo(96),
        },
        {
          type: 'status_change',
          message: 'Status changed from "mitigated" to "resolved".',
          authorName: 'Maya Kapoor',
          author: secondaryUser._id,
          createdAt: hoursAgo(95.6),
        },
      ],
    },
  ];

  for (const def of incidentDefinitions) {
    const existing = await Incident.findOne({ key: def.key });
    if (!existing) {
      await Incident.create(def);
    }
  }

  return {
    seeded: true,
    users: 2,
    services: services.length,
    runbooks: runbooks.length,
    incidents: incidentDefinitions.length,
  };
}
