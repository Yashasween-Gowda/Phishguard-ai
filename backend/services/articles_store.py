"""
Articles Store Service
----------------------
Manages cybersecurity educational articles with pre-seeded content,
MongoDB persistence and in-memory fallback.
"""

import time
import uuid
import logging
from typing import Dict, List, Any, Optional

logger = logging.getLogger(__name__)

# ═══════════════════════════════════════════════════════════════
#  Pre-seeded Cybersecurity Articles
# ═══════════════════════════════════════════════════════════════

SEED_ARTICLES: List[Dict[str, Any]] = [
    {
        "id": "art-001",
        "title": "Understanding Phishing Attacks: A Complete Guide",
        "summary": "Learn how phishing attacks work, the psychology behind them, and how to identify and protect yourself from the most common cyber threat targeting individuals and organizations worldwide.",
        "body": """## What is Phishing?

Phishing is a type of social engineering attack where cybercriminals disguise themselves as trustworthy entities to trick victims into revealing sensitive information such as login credentials, credit card numbers, or personal data.

## How Phishing Works

Phishing attacks typically follow a predictable pattern:

1. **Reconnaissance**: Attackers research their targets, gathering information from social media, company websites, and data breaches.
2. **Weaponization**: They craft convincing messages that mimic legitimate communications from trusted organizations.
3. **Delivery**: The phishing message is sent via email, SMS, social media, or even phone calls.
4. **Exploitation**: Victims click malicious links, download infected attachments, or enter credentials on fake websites.
5. **Data Exfiltration**: Stolen credentials and data are harvested and either used directly or sold on dark web marketplaces.

## Types of Phishing Attacks

### Email Phishing
The most common form — mass-sent emails impersonating banks, tech companies, or government agencies. These emails often contain urgent language like "Your account has been compromised" to create panic.

### Spear Phishing
Highly targeted attacks aimed at specific individuals or organizations. Attackers use personal information to make messages extremely convincing.

### Whaling
A subset of spear phishing targeting C-suite executives and high-profile individuals. These attacks often involve fake legal notices, tax documents, or board communications.

### Smishing & Vishing
SMS-based (smishing) and voice-based (vishing) phishing attacks. These exploit the trust people place in text messages and phone calls.

### Clone Phishing
Attackers duplicate a legitimate email the victim previously received, replacing links or attachments with malicious versions.

## Red Flags to Watch For

- **Urgency**: "Act now or your account will be suspended!"
- **Generic greetings**: "Dear Customer" instead of your actual name
- **Suspicious URLs**: Hover over links to check the actual destination
- **Spelling/grammar errors**: Professional organizations rarely send error-filled communications
- **Unexpected attachments**: Especially .exe, .zip, or macro-enabled documents
- **Mismatched sender addresses**: The display name may look right, but the email address doesn't match

## Protection Strategies

- Enable Multi-Factor Authentication (MFA) on all accounts
- Use a password manager to generate unique passwords
- Keep software and operating systems updated
- Report suspicious emails to your IT department
- Use tools like PhishGuard AI to analyze suspicious URLs and messages
- Regularly train employees on phishing awareness""",
        "author": "PhishGuard AI Research Team",
        "category": "Phishing",
        "tags": ["phishing", "social engineering", "email security", "awareness"],
        "read_time_min": 8,
        "featured": True,
        "cover_gradient": "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
        "icon": "🎣",
        "created_at": time.time() - 86400 * 2,
    },
    {
        "id": "art-002",
        "title": "Zero-Day Vulnerabilities: The Silent Threat",
        "summary": "Explore what zero-day vulnerabilities are, why they're so dangerous, how attackers exploit them before patches exist, and what organizations can do to minimize their exposure.",
        "body": """## What is a Zero-Day Vulnerability?

A zero-day vulnerability is a software security flaw that is unknown to the vendor or developer. The term "zero-day" refers to the fact that developers have had zero days to fix the issue since it became known.

## Why Zero-Days Are Dangerous

Zero-day vulnerabilities are considered the most dangerous class of security threats because:

- **No patches exist**: Since the vendor doesn't know about the flaw, there are no fixes available
- **Detection is difficult**: Traditional signature-based security tools can't detect unknown threats
- **High value on black market**: Zero-day exploits can sell for $100,000 to $2.5 million on underground markets
- **Nation-state weapon**: Government agencies stockpile zero-days for cyber warfare and espionage

## The Zero-Day Lifecycle

### 1. Discovery
A researcher, hacker, or automated fuzzing tool discovers an unknown vulnerability in software.

### 2. Exploitation
If discovered by malicious actors, the vulnerability is weaponized into an exploit — often before the vendor is even aware.

### 3. Disclosure
The vulnerability may be:
- **Responsibly disclosed** to the vendor (ethical path)
- **Sold** to governments or exploit brokers
- **Used in attacks** before anyone knows (worst case)

### 4. Patch Development
Once the vendor learns of the flaw, they race to develop and deploy a security patch.

### 5. Patch Deployment
Users and organizations must apply the patch — but this can take weeks or months across large enterprises.

## Notable Zero-Day Attacks

- **Stuxnet (2010)**: Used four zero-days to sabotage Iranian nuclear centrifuges
- **Log4Shell (2021)**: Critical RCE vulnerability in Apache Log4j affecting millions of systems
- **MOVEit (2023)**: File transfer vulnerability exploited by Cl0p ransomware gang
- **Chrome V8 Zero-Days**: Google regularly patches actively exploited zero-days in Chrome

## Defense Strategies

- Implement defense-in-depth security architecture
- Use behavior-based detection (EDR/XDR) instead of relying solely on signatures
- Apply the principle of least privilege
- Segment networks to limit lateral movement
- Monitor for anomalous behavior patterns
- Keep all software updated to reduce the overall attack surface
- Consider virtual patching through WAFs and IPS systems""",
        "author": "PhishGuard AI Research Team",
        "category": "Vulnerabilities",
        "tags": ["zero-day", "exploits", "vulnerability management", "patching"],
        "read_time_min": 7,
        "featured": True,
        "cover_gradient": "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
        "icon": "💥",
        "created_at": time.time() - 86400 * 5,
    },
    {
        "id": "art-003",
        "title": "Ransomware: How It Works and How to Defend Against It",
        "summary": "A deep dive into ransomware mechanics, the evolving tactics of ransomware gangs, real-world case studies, and comprehensive defense strategies for organizations of all sizes.",
        "body": """## What is Ransomware?

Ransomware is malicious software that encrypts a victim's files or locks their system, demanding a ransom payment (usually in cryptocurrency) to restore access.

## The Evolution of Ransomware

### Early Days (1989-2012)
The first ransomware, the AIDS Trojan, was distributed via floppy disks. Early variants used weak encryption that could be reversed.

### CryptoLocker Era (2013-2016)
Strong encryption (RSA-2048) made file recovery impossible without the decryption key. Bitcoin enabled anonymous payments.

### Ransomware-as-a-Service (2017-Present)
Criminal organizations now offer RaaS platforms where affiliates can launch attacks with minimal technical knowledge, sharing profits with the developers.

### Double & Triple Extortion (2020-Present)
Modern ransomware gangs:
1. **Encrypt** files and demand ransom
2. **Exfiltrate** data and threaten to publish it
3. **DDoS** the victim's infrastructure for additional pressure

## Common Attack Vectors

- **Phishing emails** with malicious attachments or links
- **Exploiting RDP** (Remote Desktop Protocol) with weak or stolen credentials
- **Software vulnerabilities** in unpatched systems
- **Supply chain attacks** compromising trusted software updates
- **Drive-by downloads** from compromised websites

## Notable Ransomware Incidents

- **WannaCry (2017)**: Affected 200,000+ systems across 150 countries using the EternalBlue exploit
- **Colonial Pipeline (2021)**: Disrupted fuel supply across the U.S. East Coast; $4.4M ransom paid
- **Kaseya VSA (2021)**: Supply chain attack affecting 1,500+ businesses worldwide
- **Royal Mail (2023)**: LockBit ransomware disrupted international mail services

## Defense Framework

### Prevention
- Implement email filtering and web proxies
- Disable unnecessary RDP access
- Apply patches promptly
- Use application whitelisting

### Detection
- Deploy EDR solutions on all endpoints
- Monitor for unusual file encryption activity
- Alert on lateral movement patterns
- Use canary files to detect encryption

### Recovery
- Maintain offline, immutable backups (3-2-1 rule)
- Test backup restoration regularly
- Have an incident response plan ready
- Consider cyber insurance

### Policy
- Never pay the ransom if possible — it funds criminal operations
- Report incidents to law enforcement (FBI IC3, CISA)
- Engage professional incident response teams""",
        "author": "PhishGuard AI Research Team",
        "category": "Malware",
        "tags": ["ransomware", "malware", "incident response", "backup"],
        "read_time_min": 10,
        "featured": False,
        "cover_gradient": "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
        "icon": "🔒",
        "created_at": time.time() - 86400 * 3,
    },
    {
        "id": "art-004",
        "title": "Social Engineering: The Human Factor in Cybersecurity",
        "summary": "Understand why humans are the weakest link in security, the psychological principles attackers exploit, and how to build a security-aware culture in your organization.",
        "body": """## The Human Vulnerability

Despite billions spent on firewalls, encryption, and security tools, over 90% of successful cyber attacks involve some form of social engineering. Attackers target humans because they are consistently the weakest link in any security chain.

## Psychological Principles Exploited

### Authority
People tend to comply with requests from perceived authority figures. Attackers impersonate CEOs, IT admins, or law enforcement.

### Urgency
Creating a sense of time pressure prevents victims from thinking critically. "Your account will be deleted in 24 hours!"

### Reciprocity
Offering something of value (fake gift cards, free software) creates a sense of obligation to reciprocate by clicking a link or sharing information.

### Social Proof
"1,000 employees have already completed this verification" — people follow the crowd.

### Fear
Threatening negative consequences: "Your computer has been infected with 47 viruses!"

### Curiosity
"Someone shared a photo of you" or "Confidential salary information leaked" — irresistible bait.

## Common Social Engineering Techniques

### Pretexting
Creating a fabricated scenario to extract information. Example: calling a help desk pretending to be a new employee who forgot their password.

### Baiting
Leaving infected USB drives in parking lots or common areas, labeled with enticing titles like "Q4 Salary Review" or "Layoff Plans."

### Tailgating/Piggybacking
Following authorized personnel through secure doors without proper authentication.

### Quid Pro Quo
Offering a service in exchange for information. Example: "I'm from IT support, I need your password to fix the email issue you reported."

### Watering Hole Attacks
Compromising websites frequently visited by the target group, infecting visitors with malware.

## Building a Security-Aware Culture

1. **Regular training**: Conduct monthly phishing simulations and awareness sessions
2. **Positive reinforcement**: Reward employees who report suspicious activity
3. **Clear reporting channels**: Make it easy to report potential threats
4. **Lead by example**: Executive participation in security programs
5. **Measure and improve**: Track metrics like phishing click rates over time
6. **Create a blame-free environment**: Employees should feel safe reporting mistakes""",
        "author": "PhishGuard AI Research Team",
        "category": "Social Engineering",
        "tags": ["social engineering", "psychology", "awareness", "training"],
        "read_time_min": 9,
        "featured": False,
        "cover_gradient": "linear-gradient(135deg, #eab308 0%, #ca8a04 100%)",
        "icon": "🧠",
        "created_at": time.time() - 86400 * 7,
    },
    {
        "id": "art-005",
        "title": "Network Security Fundamentals: Firewalls, IDS, and Beyond",
        "summary": "Master the essential building blocks of network security including firewalls, intrusion detection systems, network segmentation, and modern zero-trust architecture.",
        "body": """## Network Security Overview

Network security encompasses the policies, practices, and technologies designed to protect the integrity, confidentiality, and accessibility of computer networks and data.

## Core Network Security Components

### Firewalls
Firewalls act as gatekeepers between trusted internal networks and untrusted external networks.

**Types:**
- **Packet Filtering**: Examines packet headers (source/destination IP, port)
- **Stateful Inspection**: Tracks active connections and makes decisions based on context
- **Application Layer (WAF)**: Inspects application-level traffic (HTTP, DNS)
- **Next-Generation (NGFW)**: Combines traditional firewall with deep packet inspection, IPS, and threat intelligence

### Intrusion Detection & Prevention Systems (IDS/IPS)
- **IDS**: Monitors network traffic and alerts on suspicious activity (passive)
- **IPS**: Actively blocks detected threats in real-time (active)
- **Signature-based**: Matches known attack patterns
- **Anomaly-based**: Detects deviations from baseline behavior

### Network Segmentation
Dividing networks into isolated segments limits the blast radius of a breach.

**Best Practices:**
- Separate guest, employee, and server networks
- Use VLANs and subnets strategically
- Implement micro-segmentation in cloud environments
- Apply strict firewall rules between segments

## Zero Trust Architecture

The traditional "castle and moat" model assumes everything inside the network is trusted. Zero Trust flips this: **"Never trust, always verify."**

### Core Principles:
1. **Verify explicitly**: Always authenticate and authorize based on all available data points
2. **Least privilege access**: Limit user access to only what's needed
3. **Assume breach**: Minimize blast radius and segment access

### Implementation Steps:
- Deploy identity-aware proxies
- Implement MFA everywhere
- Use software-defined perimeters (SDP)
- Encrypt all traffic (even internal)
- Continuously monitor and validate

## DNS Security

DNS is often overlooked but is a critical attack surface:
- **DNS tunneling**: Exfiltrating data through DNS queries
- **DNS spoofing**: Redirecting users to malicious sites
- **Protection**: Use DNSSEC, DNS filtering, and encrypted DNS (DoH/DoT)

## VPN & Remote Access Security

- Use modern VPN protocols (WireGuard, IKEv2)
- Implement split tunneling carefully
- Consider Zero Trust Network Access (ZTNA) as a VPN alternative
- Monitor for compromised VPN credentials""",
        "author": "PhishGuard AI Research Team",
        "category": "Network Security",
        "tags": ["network security", "firewall", "IDS", "zero trust"],
        "read_time_min": 11,
        "featured": False,
        "cover_gradient": "linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)",
        "icon": "🌐",
        "created_at": time.time() - 86400 * 10,
    },
    {
        "id": "art-006",
        "title": "OSINT: Open Source Intelligence for Cyber Defense",
        "summary": "Discover how open-source intelligence gathering techniques are used by both attackers and defenders, including essential tools and methodologies for threat intelligence.",
        "body": """## What is OSINT?

Open Source Intelligence (OSINT) is the collection and analysis of information from publicly available sources to produce actionable intelligence. In cybersecurity, OSINT is used for both offensive (penetration testing) and defensive (threat intelligence) purposes.

## OSINT Sources

### Surface Web
- Company websites, press releases, job postings
- Social media profiles (LinkedIn, Twitter, GitHub)
- Public records, court documents, SEC filings
- News articles and blog posts

### Deep Web
- Academic databases and research papers
- Government databases and public records
- Pastebin and code-sharing platforms
- Archived web pages (Wayback Machine)

### Technical Sources
- DNS records, WHOIS data, SSL certificates
- Shodan (Internet-connected device search)
- BGP routing information
- Code repositories (GitHub, GitLab)

## Essential OSINT Tools

### Reconnaissance
- **theHarvester**: Gathers emails, names, subdomains from public sources
- **Maltego**: Visual link analysis for mapping relationships
- **Recon-ng**: Modular web reconnaissance framework
- **SpiderFoot**: Automated OSINT collection

### Domain & IP Intelligence
- **Shodan**: Search engine for Internet-connected devices
- **Censys**: Internet-wide scanning and analysis
- **VirusTotal**: Multi-engine malware and URL analysis
- **SecurityTrails**: Historical DNS and domain intelligence

### Social Media
- **Sherlock**: Username enumeration across platforms
- **Social Searcher**: Real-time social media search
- **TweetDeck**: Twitter monitoring and analysis

## OSINT for Defenders

### Attack Surface Mapping
Discover what an attacker can see about your organization:
- Exposed services and open ports
- Employee information on social media
- Leaked credentials on paste sites
- Subdomains and forgotten infrastructure

### Threat Intelligence
- Monitor dark web forums for mentions of your organization
- Track threat actor TTPs (Tactics, Techniques, and Procedures)
- Identify phishing domains mimicking your brand
- Subscribe to threat intelligence feeds (AlienVault OTX, MISP)

### Incident Investigation
- Analyze suspicious IPs, domains, and file hashes
- Correlate indicators of compromise (IOCs)
- Trace attack infrastructure

## OSINT Ethics & Legal Considerations

- Only collect information from genuinely public sources
- Respect privacy laws (GDPR, CCPA)
- Don't access systems without authorization
- Document your methodology for legal defensibility
- Follow your organization's acceptable use policies""",
        "author": "PhishGuard AI Research Team",
        "category": "Threat Intelligence",
        "tags": ["OSINT", "threat intelligence", "reconnaissance", "tools"],
        "read_time_min": 9,
        "featured": True,
        "cover_gradient": "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
        "icon": "🔍",
        "created_at": time.time() - 86400 * 4,
    },
    {
        "id": "art-007",
        "title": "Cloud Security Best Practices for 2026",
        "summary": "Navigate the complex landscape of cloud security with actionable guidance on securing AWS, Azure, and GCP environments, IAM policies, data protection, and compliance.",
        "body": """## The Cloud Security Challenge

As organizations migrate to the cloud, the attack surface shifts dramatically. Misconfigured cloud resources are now the #1 cause of data breaches, surpassing traditional network attacks.

## Shared Responsibility Model

Understanding who is responsible for what is critical:

- **Cloud Provider**: Physical security, hypervisor, network infrastructure
- **Customer**: Data, access management, application security, OS patching
- **Shared**: Encryption, network controls, monitoring

## Top Cloud Security Risks

### 1. Misconfiguration
The leading cause of cloud breaches. Common mistakes:
- Public S3 buckets or storage blobs
- Overly permissive security groups
- Default credentials on cloud services
- Disabled logging and monitoring

### 2. Identity & Access Management (IAM)
- Over-privileged service accounts
- Lack of MFA for console access
- Stale access keys and unused roles
- Cross-account access without proper controls

### 3. Data Exposure
- Unencrypted data at rest and in transit
- Sensitive data in logs and error messages
- Insecure API endpoints
- Inadequate backup encryption

## Security Best Practices

### Identity & Access
- Implement least privilege access for all users and services
- Use temporary credentials (IAM roles, service accounts) instead of long-lived keys
- Enable MFA for all human users
- Regularly audit and rotate credentials
- Use identity federation (SSO) where possible

### Network Security
- Use private subnets for backend services
- Implement security groups as micro-firewalls
- Deploy WAF for public-facing applications
- Use VPC peering or private endpoints instead of public internet
- Enable flow logs for traffic analysis

### Data Protection
- Encrypt everything at rest (AES-256) and in transit (TLS 1.3)
- Use customer-managed encryption keys (CMK) for sensitive data
- Implement data classification and tagging
- Enable versioning and MFA delete on storage buckets
- Use data loss prevention (DLP) tools

### Monitoring & Detection
- Enable cloud-native logging (CloudTrail, Azure Monitor, GCP Audit Logs)
- Deploy CSPM (Cloud Security Posture Management) tools
- Set up alerts for critical configuration changes
- Use SIEM integration for centralized monitoring
- Implement automated remediation for common misconfigurations

### Compliance
- Map cloud controls to regulatory frameworks (SOC 2, ISO 27001, HIPAA)
- Use infrastructure-as-code (Terraform, CloudFormation) for consistent deployments
- Implement automated compliance scanning
- Maintain audit trails for all changes""",
        "author": "PhishGuard AI Research Team",
        "category": "Cloud Security",
        "tags": ["cloud", "AWS", "Azure", "IAM", "compliance"],
        "read_time_min": 10,
        "featured": False,
        "cover_gradient": "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
        "icon": "☁️",
        "created_at": time.time() - 86400 * 6,
    },
    {
        "id": "art-008",
        "title": "Incident Response: Building Your Cyber Emergency Playbook",
        "summary": "Learn how to prepare for, detect, contain, and recover from security incidents with a structured incident response framework and real-world playbook templates.",
        "body": """## Why Incident Response Matters

The question is not *if* you'll experience a security incident, but *when*. Organizations with a well-practiced incident response plan reduce breach costs by an average of $2.66 million (IBM Cost of a Data Breach Report).

## The NIST Incident Response Framework

### Phase 1: Preparation
The most critical phase — done before any incident occurs.

**Key Activities:**
- Establish an Incident Response Team (IRT) with clear roles
- Document response procedures for common incident types
- Deploy detection tools (SIEM, EDR, NDR)
- Conduct tabletop exercises quarterly
- Maintain communication templates and contact lists
- Establish relationships with law enforcement and legal counsel

### Phase 2: Detection & Analysis
Identifying that an incident has occurred and understanding its scope.

**Detection Sources:**
- Security alerts from SIEM/EDR
- User reports of suspicious activity
- Threat intelligence feeds
- Anomaly detection systems
- External notifications (customers, partners, law enforcement)

**Analysis Steps:**
- Validate the alert (true positive vs. false positive)
- Determine the attack vector and entry point
- Assess the scope of compromise
- Classify severity (Critical/High/Medium/Low)
- Document everything in an incident ticket

### Phase 3: Containment
Limiting the damage while preserving evidence.

**Short-term Containment:**
- Isolate affected systems from the network
- Block malicious IPs and domains
- Disable compromised accounts
- Preserve forensic images before remediation

**Long-term Containment:**
- Apply temporary fixes and workarounds
- Increase monitoring on affected systems
- Implement additional access controls

### Phase 4: Eradication
Removing the threat from the environment.

- Identify and remove all malware
- Close exploited vulnerabilities
- Reset all compromised credentials
- Patch affected systems
- Verify removal through thorough scanning

### Phase 5: Recovery
Restoring systems to normal operations.

- Restore from clean backups
- Gradually reintroduce systems to production
- Monitor restored systems intensively
- Validate data integrity
- Confirm normal business operations

### Phase 6: Lessons Learned
The most often skipped but arguably most valuable phase.

- Conduct a post-incident review within 72 hours
- Document timeline, actions taken, and outcomes
- Identify what worked well and what didn't
- Update procedures and detection rules
- Share anonymized findings with the security community

## Building Your Playbook

Create specific playbooks for common scenarios:
- **Ransomware**: Isolation procedures, backup verification, communication plan
- **Data Breach**: Legal notification requirements, customer communication
- **Insider Threat**: HR coordination, evidence preservation
- **DDoS Attack**: Traffic filtering, CDN failover, ISP coordination
- **Business Email Compromise**: Financial transaction verification, account recovery""",
        "author": "PhishGuard AI Research Team",
        "category": "Incident Response",
        "tags": ["incident response", "NIST", "forensics", "playbook"],
        "read_time_min": 12,
        "featured": False,
        "cover_gradient": "linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)",
        "icon": "🚨",
        "created_at": time.time() - 86400 * 8,
    },
    {
        "id": "art-009",
        "title": "Password Security & Multi-Factor Authentication",
        "summary": "Why passwords alone are not enough, the science behind strong authentication, passkeys, hardware tokens, and building a robust MFA strategy for your organization.",
        "body": """## The Password Problem

Despite decades of awareness campaigns, weak passwords remain one of the top attack vectors:

- **81%** of data breaches involve weak or stolen passwords
- The average person has **100+** online accounts
- **65%** of people reuse passwords across multiple sites
- Credential stuffing attacks test billions of stolen credentials automatically

## What Makes a Strong Password?

### Length Over Complexity
A 16-character passphrase like "correct-horse-battery-staple" is stronger than "P@s$w0rd!" despite being easier to remember.

### Password Entropy
- 8 characters (lowercase): 26^8 = ~208 billion combinations
- 12 characters (mixed): 72^12 = ~19 sextillion combinations
- 16 characters (all types): 95^16 = ~4.4 × 10^31 combinations

### Password Manager Best Practices
- Use a reputable password manager (Bitwarden, 1Password, KeePass)
- Generate unique 16+ character passwords for every account
- Protect the master password with MFA
- Enable breach monitoring features
- Share passwords securely through vault sharing, never via email or chat

## Multi-Factor Authentication (MFA)

MFA requires two or more of the following factors:
1. **Something you know**: Password, PIN, security questions
2. **Something you have**: Phone, hardware token, smart card
3. **Something you are**: Fingerprint, face scan, iris recognition

### MFA Methods Ranked by Security

| Method | Security Level | Phishing Resistant? |
|--------|---------------|---------------------|
| SMS OTP | Low | No |
| Email OTP | Low | No |
| Authenticator App (TOTP) | Medium | No |
| Push Notifications | Medium | Partially |
| Hardware Keys (FIDO2/WebAuthn) | High | Yes |
| Passkeys | High | Yes |

### Why SMS MFA Is Weak
- SIM swapping attacks can redirect SMS messages
- SS7 protocol vulnerabilities allow interception
- Social engineering of mobile carrier support staff
- Malware on phones can read SMS messages

## The Future: Passkeys

Passkeys represent the future of authentication:
- Based on FIDO2/WebAuthn standards
- Use public-key cryptography (no shared secrets)
- Phishing-resistant by design
- Synced across devices via cloud keystores
- Supported by Apple, Google, and Microsoft

## Organizational MFA Strategy

1. **Start with high-risk accounts**: Admin accounts, email, VPN
2. **Choose appropriate MFA methods**: Hardware keys for admins, authenticator apps for general users
3. **Enforce MFA everywhere**: All cloud services, VPN, and remote access
4. **Plan for recovery**: Backup MFA methods, recovery codes, admin override procedures
5. **Monitor MFA fatigue attacks**: Alert on excessive MFA prompts (push bombing)""",
        "author": "PhishGuard AI Research Team",
        "category": "Authentication",
        "tags": ["passwords", "MFA", "authentication", "passkeys", "FIDO2"],
        "read_time_min": 10,
        "featured": False,
        "cover_gradient": "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
        "icon": "🔑",
        "created_at": time.time() - 86400 * 9,
    },
    {
        "id": "art-010",
        "title": "AI in Cybersecurity: Defending with Machine Learning",
        "summary": "Explore how artificial intelligence and machine learning are revolutionizing cyber defense, from anomaly detection to automated threat hunting, and the emerging risks of adversarial AI.",
        "body": """## AI-Powered Cyber Defense

Machine learning is transforming cybersecurity by enabling systems to detect threats that traditional rule-based approaches miss. PhishGuard AI itself uses ML models for phishing detection — but the applications extend far beyond.

## How ML Is Used in Security

### Anomaly Detection
ML models learn what "normal" looks like and flag deviations:
- **User Behavior Analytics (UBA)**: Detecting compromised accounts by identifying unusual login times, locations, or access patterns
- **Network Traffic Analysis**: Identifying command-and-control communications, data exfiltration, and lateral movement
- **System Behavior**: Detecting processes that deviate from established baselines

### Phishing Detection
This is where PhishGuard AI operates:
- **URL Analysis**: Extracting features from URLs (length, special characters, domain age, SSL certificates) and classifying them using trained models
- **Email Content Analysis**: NLP-based analysis of email text for urgency cues, suspicious phrases, and impersonation attempts
- **Visual Similarity**: Detecting phishing pages that visually mimic legitimate websites

### Malware Classification
- **Static Analysis**: Analyzing file headers, imports, and byte patterns without executing the file
- **Dynamic Analysis**: Monitoring behavior in sandbox environments
- **Family Classification**: Grouping malware variants into families for threat intelligence

### Threat Intelligence
- **IOC Correlation**: Automatically linking indicators of compromise across sources
- **Dark Web Monitoring**: NLP analysis of underground forums and marketplaces
- **Predictive Analysis**: Forecasting likely attack targets and methods

## The Adversarial AI Challenge

Attackers are also leveraging AI:

### AI-Generated Phishing
Large language models can create highly convincing, grammatically perfect phishing emails that bypass traditional detection.

### Deepfakes
AI-generated audio and video can impersonate executives for business email compromise and vishing attacks.

### Adversarial Machine Learning
Attackers can craft inputs specifically designed to fool ML models — adding subtle perturbations that cause misclassification.

### Automated Vulnerability Discovery
AI tools can discover and exploit vulnerabilities faster than human researchers.

## Building an AI Security Strategy

1. **Layer your defenses**: Don't rely solely on AI — combine with traditional security controls
2. **Train on your data**: Generic models are less effective than those trained on your organization's specific patterns
3. **Monitor model drift**: Retrain models regularly as threats evolve
4. **Human in the loop**: Use AI for detection and prioritization, but keep humans in decision-making
5. **Red team your AI**: Test your ML models against adversarial attacks
6. **Ethical considerations**: Ensure AI systems respect privacy and avoid bias in threat scoring""",
        "author": "PhishGuard AI Research Team",
        "category": "AI & ML",
        "tags": ["artificial intelligence", "machine learning", "anomaly detection", "NLP"],
        "read_time_min": 11,
        "featured": True,
        "cover_gradient": "linear-gradient(135deg, #a855f7 0%, #9333ea 100%)",
        "icon": "🤖",
        "created_at": time.time() - 86400 * 1,
    },
]


class ArticlesStore:
    """In-memory articles store pre-seeded with cybersecurity educational content."""
    _articles: List[Dict[str, Any]] = []
    _initialized: bool = False

    @classmethod
    def _ensure_init(cls):
        if not cls._initialized:
            cls._articles = [a.copy() for a in SEED_ARTICLES]
            cls._initialized = True

    @classmethod
    def list_articles(
        cls, limit: int = 50, category: Optional[str] = None, featured_only: bool = False
    ) -> List[Dict[str, Any]]:
        cls._ensure_init()
        articles = cls._articles
        if category:
            articles = [a for a in articles if a.get("category", "").lower() == category.lower()]
        if featured_only:
            articles = [a for a in articles if a.get("featured")]
        articles = sorted(articles, key=lambda a: a.get("created_at", 0), reverse=True)
        return articles[:limit]

    @classmethod
    def get_article(cls, article_id: str) -> Optional[Dict[str, Any]]:
        cls._ensure_init()
        for a in cls._articles:
            if a["id"] == article_id:
                return a
        return None

    @classmethod
    def get_categories(cls) -> List[str]:
        cls._ensure_init()
        cats = list(set(a.get("category", "General") for a in cls._articles))
        cats.sort()
        return cats

    @classmethod
    def search_articles(cls, query: str) -> List[Dict[str, Any]]:
        cls._ensure_init()
        q = query.lower()
        results = [
            a for a in cls._articles
            if q in a.get("title", "").lower()
            or q in a.get("summary", "").lower()
            or q in a.get("body", "").lower()
            or any(q in tag.lower() for tag in a.get("tags", []))
        ]
        return sorted(results, key=lambda a: a.get("created_at", 0), reverse=True)

    @classmethod
    def get_stats(cls) -> Dict[str, Any]:
        cls._ensure_init()
        return {
            "total_articles": len(cls._articles),
            "categories": len(set(a.get("category", "") for a in cls._articles)),
            "featured": sum(1 for a in cls._articles if a.get("featured")),
            "total_read_time": sum(a.get("read_time_min", 0) for a in cls._articles),
        }
