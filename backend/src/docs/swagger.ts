export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'CargoSync Backend API',
    version: '1.1.0',
    description: 'CargoSync Backend: Authentication, Companies, Invitations, Document Management & Multi-Stage Verification',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1 Base',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'phone', 'password'],
        properties: {
          name: { type: 'string', example: 'Aarav Sharma' },
          email: { type: 'string', format: 'email', example: 'aarav@cargosync.in' },
          phone: { type: 'string', example: '+919876543210' },
          password: { type: 'string', minLength: 6, example: 'SecureP@ss123' },
          role: {
            type: 'string',
            enum: ['SHIPPER', 'DRIVER', 'FLEET_MANAGER', 'COMPANY_ADMIN', 'PLATFORM_ADMIN'],
            example: 'SHIPPER',
          },
          accountType: {
            type: 'string',
            enum: ['INDIVIDUAL', 'COMPANY'],
            example: 'INDIVIDUAL',
          },
          cityHub: { type: 'string', example: 'Delhi NCR' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'aarav@cargosync.in' },
          password: { type: 'string', example: 'SecureP@ss123' },
        },
      },
      PresignUploadRequest: {
        type: 'object',
        required: ['category', 'type', 'fileName', 'fileSize', 'mimeType'],
        properties: {
          category: { type: 'string', enum: ['INDIVIDUAL', 'COMPANY'] },
          type: {
            type: 'string',
            enum: ['AADHAAR', 'DRIVING_LICENCE', 'PAN', 'RC', 'GST_CERTIFICATE', 'INCORPORATION', 'BANK_STATEMENT'],
          },
          fileName: { type: 'string', example: 'driving_licence.pdf' },
          fileSize: { type: 'integer', example: 1048576 },
          mimeType: { type: 'string', example: 'application/pdf' },
          companyId: { type: 'string', format: 'uuid' },
        },
      },
      RegisterDocumentRequest: {
        type: 'object',
        required: ['category', 'type', 's3Key', 'fileName', 'fileSize', 'mimeType'],
        properties: {
          category: { type: 'string', enum: ['INDIVIDUAL', 'COMPANY'] },
          type: {
            type: 'string',
            enum: ['AADHAAR', 'DRIVING_LICENCE', 'PAN', 'RC', 'GST_CERTIFICATE', 'INCORPORATION', 'BANK_STATEMENT'],
          },
          s3Key: { type: 'string', example: 'documents/users/123/driving_licence.pdf' },
          fileName: { type: 'string', example: 'driving_licence.pdf' },
          fileSize: { type: 'integer', example: 1048576 },
          mimeType: { type: 'string', example: 'application/pdf' },
          companyId: { type: 'string', format: 'uuid' },
        },
      },
      VerificationDecisionRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['VERIFIED', 'CORRECTION_REQUIRED', 'REJECTED'] },
          remarks: { type: 'string', example: 'Documents verified and approved.' },
          documentDecisions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                documentId: { type: 'string', format: 'uuid' },
                status: { type: 'string', enum: ['APPROVED', 'REJECTED', 'CORRECTION_REQUIRED'] },
                remarks: { type: 'string' },
              },
            },
          },
        },
      },
      CreateShipmentRequest: {
        type: 'object',
        required: [
          'goodsDescription',
          'pickupAddress',
          'pickupCity',
          'pickupLat',
          'pickupLng',
          'pickupContactName',
          'pickupContactPhone',
          'pickupWindowStart',
          'pickupWindowEnd',
          'deliveryAddress',
          'deliveryCity',
          'deliveryLat',
          'deliveryLng',
          'deliveryContactName',
          'deliveryContactPhone',
          'deliveryWindowEnd',
          'weightKg',
        ],
        properties: {
          title: { type: 'string', example: 'Industrial Steel Coils' },
          goodsDescription: { type: 'string', example: 'High-tensile cold-rolled steel coils' },
          category: {
            type: 'string',
            enum: ['GENERAL_CARGO', 'PERISHABLE', 'FRAGILE', 'HAZARDOUS', 'ELECTRONICS', 'HEAVY_MACHINERY', 'AGRICULTURE', 'TEXTILES', 'PHARMACEUTICAL', 'OTHER'],
            example: 'HEAVY_MACHINERY',
          },
          pickupAddress: { type: 'string', example: 'Plot 42, Sector 18, Industrial Area' },
          pickupCity: { type: 'string', example: 'Gurugram' },
          pickupState: { type: 'string', example: 'Haryana' },
          pickupPincode: { type: 'string', example: '122015' },
          pickupLat: { type: 'number', example: 28.4595 },
          pickupLng: { type: 'number', example: 77.0266 },
          pickupContactName: { type: 'string', example: 'Rajesh Kumar' },
          pickupContactPhone: { type: 'string', example: '+919876543210' },
          pickupWindowStart: { type: 'string', format: 'date-time' },
          pickupWindowEnd: { type: 'string', format: 'date-time' },
          deliveryAddress: { type: 'string', example: 'Wholesale Depot, Phase 2' },
          deliveryCity: { type: 'string', example: 'Jaipur' },
          deliveryState: { type: 'string', example: 'Rajasthan' },
          deliveryPincode: { type: 'string', example: '302001' },
          deliveryLat: { type: 'number', example: 26.9124 },
          deliveryLng: { type: 'number', example: 75.7873 },
          deliveryContactName: { type: 'string', example: 'Amit Sharma' },
          deliveryContactPhone: { type: 'string', example: '+919876543211' },
          deliveryWindowStart: { type: 'string', format: 'date-time' },
          deliveryWindowEnd: { type: 'string', format: 'date-time' },
          weightKg: { type: 'number', example: 4500 },
          quantity: { type: 'integer', example: 12 },
          volumeCbm: { type: 'number', example: 18.5 },
          requiredTruckType: {
            type: 'string',
            enum: ['OPEN_BODY', 'CONTAINER', 'TRAILER', 'TANKER', 'REFRIGERATED', 'FLATBED', 'ANY'],
            example: 'FLATBED',
          },
          requiredCapacityTonnes: { type: 'number', example: 6 },
          specialInstructions: { type: 'string', example: 'Use heavy-duty crane for unloading' },
          fragile: { type: 'boolean', example: false },
          requiresTemperatureControl: { type: 'boolean', example: false },
          estimatedPrice: { type: 'number', example: 35000 },
          currency: { type: 'string', example: 'INR' },
          companyId: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['DRAFT', 'POSTED'], example: 'DRAFT' },
        },
      },
      UpdateShipmentRequest: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          goodsDescription: { type: 'string' },
          weightKg: { type: 'number' },
          estimatedPrice: { type: 'number' },
          specialInstructions: { type: 'string' },
        },
      },
      CancelShipmentRequest: {
        type: 'object',
        properties: {
          reason: { type: 'string', example: 'Order rescheduled by consignee' },
        },
      },
      TransitionStatusRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: {
            type: 'string',
            enum: ['DRAFT', 'POSTED', 'BOOKED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED'],
          },
          reason: { type: 'string' },
        },
      },
      CreateTruckRequest: {
        type: 'object',
        required: ['registrationNumber', 'capacityTonnes', 'currentCity', 'currentLat', 'currentLng'],
        properties: {
          registrationNumber: { type: 'string', example: 'DL01AB1234' },
          truckType: {
            type: 'string',
            enum: ['OPEN_BODY', 'CONTAINER', 'TRAILER', 'TANKER', 'REFRIGERATED', 'FLATBED', 'ANY'],
            example: 'CONTAINER',
          },
          capacityTonnes: { type: 'number', example: 10 },
          availableCapacityTonnes: { type: 'number', example: 8.5 },
          currentCity: { type: 'string', example: 'Delhi' },
          currentLat: { type: 'number', example: 28.6139 },
          currentLng: { type: 'number', example: 77.209 },
          hasRefrigeration: { type: 'boolean', example: false },
          hasLiftgate: { type: 'boolean', example: false },
          hasGpsTracking: { type: 'boolean', example: true },
          hazmatCertified: { type: 'boolean', example: false },
        },
      },
      EvaluateConsolidationRequest: {
        type: 'object',
        required: ['shipmentIds'],
        properties: {
          shipmentIds: {
            type: 'array',
            items: { type: 'string', format: 'uuid' },
          },
          truckId: { type: 'string', format: 'uuid' },
        },
      },
      CreateBookingRequest: {
        type: 'object',
        required: ['shipmentId', 'truckId'],
        properties: {
          shipmentId: { type: 'string', format: 'uuid' },
          truckId: { type: 'string', format: 'uuid' },
          agreedPrice: { type: 'number', example: 18500 },
          currency: { type: 'string', default: 'INR' },
          notes: { type: 'string', example: 'Fragile handling required' },
        },
      },
      RejectBookingRequest: {
        type: 'object',
        required: ['rejectionReason'],
        properties: {
          rejectionReason: { type: 'string', example: 'Truck committed to prior contract' },
        },
      },
      CancelBookingRequest: {
        type: 'object',
        required: ['cancellationReason'],
        properties: {
          cancellationReason: { type: 'string', example: 'Order rescheduled by consignee' },
        },
      },
      CreateTripRequest: {
        type: 'object',
        required: ['bookingIds'],
        properties: {
          bookingIds: {
            type: 'array',
            items: { type: 'string', format: 'uuid' },
          },
          truckId: { type: 'string', format: 'uuid' },
          driverId: { type: 'string', format: 'uuid' },
          plannedDeparture: { type: 'string', format: 'date-time' },
          plannedArrival: { type: 'string', format: 'date-time' },
          notes: { type: 'string' },
        },
      },
      AssignDriverRequest: {
        type: 'object',
        required: ['driverId'],
        properties: {
          driverId: { type: 'string', format: 'uuid' },
        },
      },
      UpdateTripStatusRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['STARTED', 'COMPLETED', 'CANCELLED'] },
          cancellationReason: { type: 'string' },
        },
      },
      UpdateStopStatusRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['ARRIVED', 'COMPLETED', 'SKIPPED'] },
          notes: { type: 'string' },
        },
      },
      CreateLocationUpdateRequest: {
        type: 'object',
        required: ['latitude', 'longitude'],
        properties: {
          latitude: { type: 'number', minimum: -90, maximum: 90, example: 28.6139 },
          longitude: { type: 'number', minimum: -180, maximum: 180, example: 77.209 },
          heading: { type: 'number', minimum: 0, maximum: 360, example: 180 },
          speed: { type: 'number', minimum: 0, example: 55.4 },
          accuracy: { type: 'number', minimum: 0, example: 5.0 },
          timestamp: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        summary: 'Register new user',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } } },
        },
        responses: { 201: { description: 'Registration successful' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'User login',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: { 200: { description: 'Login successful' } },
      },
    },
    '/documents/presign-upload': {
      post: {
        summary: 'Generate presigned S3 upload URL with role & size validation',
        tags: ['Documents'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/PresignUploadRequest' } } },
        },
        responses: { 200: { description: 'Presigned upload URL generated' } },
      },
    },
    '/documents': {
      post: {
        summary: 'Register uploaded document metadata',
        tags: ['Documents'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterDocumentRequest' } } },
        },
        responses: { 201: { description: 'Document registered' } },
      },
      get: {
        summary: 'List documents for caller or company',
        tags: ['Documents'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'List of documents' } },
      },
    },
    '/documents/{id}/download': {
      get: {
        summary: 'Get presigned download URL for document',
        tags: ['Documents'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Presigned download URL' } },
      },
    },
    '/verification/user/submit': {
      post: {
        summary: 'Submit uploaded KYC documents for manual review',
        tags: ['Verification'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Submitted for manual review' } },
      },
    },
    '/verification/user/status': {
      get: {
        summary: 'Get user KYC status, requirements checklist, and review history',
        tags: ['Verification'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current KYC status' } },
      },
    },
    '/verification/user/resubmit': {
      post: {
        summary: 'Resubmit user KYC after correcting requested documents',
        tags: ['Verification'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Resubmitted for review' } },
      },
    },
    '/verification/company/{companyId}/submit': {
      post: {
        summary: 'Submit company statutory documents for manual review',
        tags: ['Verification'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'companyId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Company documents submitted' } },
      },
    },
    '/verification/company/{companyId}/status': {
      get: {
        summary: 'Get company verification status, documents, and audit history',
        tags: ['Verification'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'companyId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Company verification status' } },
      },
    },
    '/verification/company/{companyId}/resubmit': {
      post: {
        summary: 'Resubmit company documents after correcting requested items',
        tags: ['Verification'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'companyId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Resubmitted' } },
      },
    },
    '/verification/admin/queue': {
      get: {
        summary: 'List pending user and company verification reviews (Platform Admin only)',
        tags: ['Verification - Admin'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Queue of pending reviews' } },
      },
    },
    '/verification/admin/user/{id}/decision': {
      post: {
        summary: 'Approve, reject, or request corrections for user KYC (Platform Admin only)',
        tags: ['Verification - Admin'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/VerificationDecisionRequest' } } },
        },
        responses: { 200: { description: 'Decision recorded' } },
      },
    },
    '/verification/admin/company/{id}/decision': {
      post: {
        summary: 'Approve, reject, or request corrections for company (Platform Admin only)',
        tags: ['Verification - Admin'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/VerificationDecisionRequest' } } },
        },
        responses: { 200: { description: 'Decision recorded' } },
      },
    },
    '/shipments': {
      post: {
        summary: 'Create a new shipment (Individual or Company Shipper)',
        tags: ['Shipments'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateShipmentRequest' } } },
        },
        responses: { 201: { description: 'Shipment created successfully' } },
      },
      get: {
        summary: 'List user or company shipments with filtering, pagination, and sorting',
        tags: ['Shipments'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'pickupCity', in: 'query', schema: { type: 'string' } },
          { name: 'deliveryCity', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'companyId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', default: 'createdAt' } },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
        ],
        responses: { 200: { description: 'Paginated list of shipments' } },
      },
    },
    '/shipments/{id}': {
      get: {
        summary: 'Get shipment details by ID',
        tags: ['Shipments'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Shipment details' }, 404: { description: 'Shipment not found' } },
      },
      put: {
        summary: 'Update shipment details (Allowed only in DRAFT or POSTED status)',
        tags: ['Shipments'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateShipmentRequest' } } },
        },
        responses: { 200: { description: 'Shipment updated successfully' }, 400: { description: 'Invalid status for update' } },
      },
    },
    '/shipments/{id}/publish': {
      post: {
        summary: 'Publish shipment to open marketplace (transitions DRAFT to POSTED)',
        tags: ['Shipments'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Shipment published successfully' } },
      },
    },
    '/shipments/{id}/status': {
      patch: {
        summary: 'Transition shipment lifecycle status',
        tags: ['Shipments'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/TransitionStatusRequest' } } },
        },
        responses: { 200: { description: 'Shipment status transitioned successfully' } },
      },
    },
    '/shipments/{id}/cancel': {
      post: {
        summary: 'Cancel shipment (Allowed in DRAFT, POSTED, or BOOKED status)',
        tags: ['Shipments'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CancelShipmentRequest' } } },
        },
        responses: { 200: { description: 'Shipment cancelled successfully' } },
      },
    },
    '/trucks': {
      post: {
        summary: 'Register new fleet vehicle (Fleet Manager / Company Admin)',
        tags: ['Fleet & Trucks'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTruckRequest' } } },
        },
        responses: { 201: { description: 'Truck registered' } },
      },
      get: {
        summary: 'List and filter fleet trucks',
        tags: ['Fleet & Trucks'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'List of trucks' } },
      },
    },
    '/matching/shipments/{id}/trucks': {
      get: {
        summary: 'Find and rank matching available trucks for a POSTED shipment',
        tags: ['Matching & Consolidation'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'maxDeadheadKm', in: 'query', schema: { type: 'number', default: 300 } },
          { name: 'capacityWeight', in: 'query', schema: { type: 'number', default: 0.35 } },
          { name: 'distanceWeight', in: 'query', schema: { type: 'number', default: 0.35 } },
          { name: 'timingWeight', in: 'query', schema: { type: 'number', default: 0.20 } },
          { name: 'featureWeight', in: 'query', schema: { type: 'number', default: 0.10 } },
        ],
        responses: { 200: { description: 'Ranked matching trucks with compatibility scores' } },
      },
    },
    '/matching/shipments/{id}/trucks/{truckId}': {
      get: {
        summary: 'Detailed compatibility and route feasibility breakdown between shipment and truck',
        tags: ['Matching & Consolidation'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'truckId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { 200: { description: 'Detailed match evaluation' } },
      },
    },
    '/matching/shipments/{id}/consolidations': {
      get: {
        summary: 'Find and rank compatible shipments for shared-load consolidation',
        tags: ['Matching & Consolidation'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'maxDetourKm', in: 'query', schema: { type: 'number', default: 200 } },
          { name: 'maxOriginRadiusKm', in: 'query', schema: { type: 'number', default: 100 } },
          { name: 'maxDestinationRadiusKm', in: 'query', schema: { type: 'number', default: 150 } },
        ],
        responses: { 200: { description: 'Ranked consolidation opportunities' } },
      },
    },
    '/matching/shipments/{id}/consolidations/{candidateId}': {
      get: {
        summary: 'View consolidation recommendation, route sequence, and estimated freight savings',
        tags: ['Matching & Consolidation'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'candidateId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { 200: { description: 'Consolidation recommendation' } },
      },
    },
    '/matching/consolidations/evaluate': {
      post: {
        summary: 'Evaluate a multi-shipment consolidation group and truck capacity fit',
        tags: ['Matching & Consolidation'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/EvaluateConsolidationRequest' } } },
        },
        responses: { 200: { description: 'Consolidation evaluation metrics' } },
      },
    },
    '/bookings': {
      post: {
        summary: 'Create a new shipment booking with matching truck',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateBookingRequest' } } },
        },
        responses: { 201: { description: 'Booking created in PENDING status' } },
      },
      get: {
        summary: 'List bookings with status, shipment, and truck filters',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'shipmentId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'truckId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'List of bookings' } },
      },
    },
    '/bookings/{id}': {
      get: {
        summary: 'Get booking details by ID',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Booking details' } },
      },
    },
    '/bookings/{id}/accept': {
      post: {
        summary: 'Accept booking request (Carrier / Fleet Manager)',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Booking accepted' } },
      },
    },
    '/bookings/{id}/reject': {
      post: {
        summary: 'Reject booking request (Carrier / Fleet Manager)',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RejectBookingRequest' } } },
        },
        responses: { 200: { description: 'Booking rejected' } },
      },
    },
    '/bookings/{id}/confirm': {
      post: {
        summary: 'Confirm accepted booking and allocate truck capacity',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Booking confirmed' } },
      },
    },
    '/bookings/{id}/cancel': {
      post: {
        summary: 'Cancel active booking',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CancelBookingRequest' } } },
        },
        responses: { 200: { description: 'Booking cancelled' } },
      },
    },
    '/trips': {
      post: {
        summary: 'Create a trip from confirmed bookings with scheduled stops',
        tags: ['Trips'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTripRequest' } } },
        },
        responses: { 201: { description: 'Trip created successfully' } },
      },
      get: {
        summary: 'List trips with status and driver filters',
        tags: ['Trips'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'truckId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'driverId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'List of trips' } },
      },
    },
    '/trips/{id}': {
      get: {
        summary: 'Get trip details, stops, and loaded shipments',
        tags: ['Trips'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Trip details' } },
      },
    },
    '/trips/{id}/assign-driver': {
      post: {
        summary: 'Assign driver to planned trip',
        tags: ['Trips'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/AssignDriverRequest' } } },
        },
        responses: { 200: { description: 'Driver assigned to trip' } },
      },
    },
    '/trips/{id}/unassign-driver': {
      post: {
        summary: 'Unassign driver from trip',
        tags: ['Trips'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Driver unassigned from trip' } },
      },
    },
    '/trips/{id}/status': {
      patch: {
        summary: 'Update trip lifecycle status (STARTED, COMPLETED, CANCELLED)',
        tags: ['Trips'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateTripStatusRequest' } } },
        },
        responses: { 200: { description: 'Trip status updated' } },
      },
    },
    '/trips/{id}/stops/{stopId}': {
      patch: {
        summary: 'Update stop execution status (ARRIVED, COMPLETED, SKIPPED)',
        tags: ['Trips'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'stopId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateStopStatusRequest' } } },
        },
        responses: { 200: { description: 'Stop status updated' } },
      },
    },
    '/fleet/overview': {
      get: {
        summary: 'Get fleet operational overview and metrics',
        tags: ['Fleet'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Fleet overview retrieved' } },
      },
    },
    '/fleet/trucks': {
      get: {
        summary: 'List fleet trucks with operational status',
        tags: ['Fleet'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Fleet trucks list retrieved' } },
      },
    },
    '/fleet/trucks/{id}': {
      get: {
        summary: 'Get fleet truck details with active trip',
        tags: ['Fleet'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Truck details retrieved' } },
      },
    },
    '/fleet/drivers': {
      get: {
        summary: 'List fleet drivers with assignment status',
        tags: ['Fleet'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Fleet drivers list retrieved' } },
      },
    },
    '/fleet/active-trips': {
      get: {
        summary: 'List active trips for fleet',
        tags: ['Fleet'],
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Active trips list retrieved' } },
      },
    },
    '/trips/{id}/locations': {
      post: {
        summary: 'Submit driver location update',
        tags: ['Tracking'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateLocationUpdateRequest' } } },
        },
        responses: { 201: { description: 'Location update recorded' } },
      },
    },
    '/trips/{id}/tracking': {
      get: {
        summary: 'Get live trip tracking details',
        tags: ['Tracking'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Trip tracking details retrieved' } },
      },
    },
    '/tracking/trips/{id}': {
      get: {
        summary: 'Get live trip tracking details',
        tags: ['Tracking'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Trip tracking details retrieved' } },
      },
    },
    '/tracking/trips/{id}/locations': {
      post: {
        summary: 'Submit driver location update',
        tags: ['Tracking'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateLocationUpdateRequest' } } },
        },
        responses: { 201: { description: 'Location update recorded' } },
      },
    },
    '/tracking/trips/{id}/stops/{stopId}': {
      patch: {
        summary: 'Update stop progress with sequential validation',
        tags: ['Tracking'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'stopId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateStopStatusRequest' } } },
        },
        responses: { 200: { description: 'Stop status updated' } },
      },
    },
  },
};
