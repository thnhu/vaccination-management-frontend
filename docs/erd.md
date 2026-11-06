```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar phone UK
        varchar password
        varchar email UK
        varchar role
        varchar full_name
        boolean active
        datetime created_at
        datetime updated_at
    }
    CITIZEN_PROFILE {
        bigint id PK
        bigint user_id FK
        varchar id_card_number UK
        date date_of_birth
        varchar gender
        varchar address
        varchar province_code FK
        varchar ward_code FK
    }
    MEDICAL_STAFF_PROFILE {
        bigint id PK
        varchar staff_code UK
        varchar specialization
        bigint user_id FK
        bigint facility_id FK
    }
    ADMINISTRATIVE_UNIT {
        varchar code PK
        varchar name
        varchar type
        varchar parent_code FK
    }
    FACILITY {
        bigint id PK
        varchar name
        varchar facility_type
        varchar address
        varchar province_code FK
        varchar ward_code FK
        varchar phone
        boolean active
        datetime created_at
        datetime updated_at
    }
    FACILITY_CAPACITY {
        bigint id PK
        bigint facility_id FK
        int max_slots_per_day
        date effective_from
        int version
    }
    VACCINE {
        bigint id PK
        varchar name UK
        varchar category
        boolean active
        datetime created_at
        datetime updated_at
    }
    DISEASE {
        bigint id PK
        varchar name UK
        varchar scientific_name
        varchar icd10_code UK
        varchar description
        boolean active
    }
    VACCINE_DISEASE {
        bigint vaccine_id PK,FK
        bigint disease_id PK,FK
    }
    VACCINE_DOSE_SCHEDULE {
        bigint id PK
        bigint vaccine_id FK
        int dose_number
        int days_after_previous
    }
    MANUFACTURER {
        bigint id PK
        varchar name UK
        varchar country_of_origin
        varchar contact_info
        boolean active
    }
    SUPPLIER {
        bigint id PK
        varchar name UK
        varchar country_of_origin
        varchar contact_info
        boolean active
    }
    VACCINE_BATCH {
        bigint id PK
        bigint vaccine_id FK
        bigint facility_id FK
        varchar batch_number
        int quantity
        int remaining
        date manufactured_date
        date expiry_date
        varchar status
        bigint manufacturer_id FK
        bigint supplier_id FK
        decimal price
        date received_date
        datetime recalled_at
        bigint recalled_by FK
        datetime imported_at
    }
    APPOINTMENT {
        bigint id PK
        bigint citizen_id FK
        bigint vaccine_id FK
        bigint facility_id FK
        bigint dose_schedule_id FK
        date preferred_date
        varchar status
        datetime created_at
        datetime updated_at
    }
    APPOINTMENT_STATUS_HISTORY {
        bigint id PK
        bigint appointment_id FK
        varchar from_status
        varchar to_status
        varchar reason
        bigint changed_by FK
        datetime changed_at
    }
    VACCINATION_RECORD {
        bigint id PK
        bigint appointment_id FK
        bigint citizen_id FK
        bigint vaccine_id FK
        bigint facility_id FK
        bigint batch_id FK
        bigint dose_schedule_id FK
        datetime administered_at
        varchar status
        varchar correction_reason
        bigint replaces_record_id FK
        bigint created_by
        datetime created_at
    }
    VACCINATION_REACTION {
        bigint id PK
        bigint record_id FK
        varchar symptom
        varchar severity
        datetime onset_at
        datetime resolved_at
        bigint reported_by FK
        varchar report_source
        datetime reported_at
    }

    USERS ||--o| CITIZEN_PROFILE : "has profile"
    USERS ||--o| MEDICAL_STAFF_PROFILE : "has profile"
    ADMINISTRATIVE_UNIT ||--o{ ADMINISTRATIVE_UNIT : "parent of"
    ADMINISTRATIVE_UNIT ||--o{ CITIZEN_PROFILE : "province"
    ADMINISTRATIVE_UNIT ||--o{ CITIZEN_PROFILE : "ward"
    ADMINISTRATIVE_UNIT ||--o{ FACILITY : "province"
    ADMINISTRATIVE_UNIT ||--o{ FACILITY : "ward"
    FACILITY ||--o{ MEDICAL_STAFF_PROFILE : "employs"
    FACILITY ||--o{ FACILITY_CAPACITY : "has capacity"
    VACCINE ||--|{ VACCINE_DOSE_SCHEDULE : "has doses"
    VACCINE ||--o{ VACCINE_DISEASE : "prevents"
    DISEASE ||--o{ VACCINE_DISEASE : "prevented by"
    VACCINE ||--o{ VACCINE_BATCH : "batched as"
    FACILITY ||--o{ VACCINE_BATCH : "stores"
    MANUFACTURER ||--o{ VACCINE_BATCH : "manufactures"
    SUPPLIER ||--o{ VACCINE_BATCH : "supplies"
    USERS ||--o{ VACCINE_BATCH : "recalled by"
    USERS ||--o{ APPOINTMENT : "citizen books"
    VACCINE ||--o{ APPOINTMENT : "booked for"
    FACILITY ||--o{ APPOINTMENT : "booked at"
    VACCINE_DOSE_SCHEDULE ||--o{ APPOINTMENT : "scheduled for"
    VACCINE_DOSE_SCHEDULE ||--o{ VACCINATION_RECORD : "administered as"
    APPOINTMENT ||--o{ APPOINTMENT_STATUS_HISTORY : "has history"
    USERS ||--o{ APPOINTMENT_STATUS_HISTORY : "changed by"
    APPOINTMENT ||--o| VACCINATION_RECORD : "leads to"
    USERS ||--o{ VACCINATION_RECORD : "citizen"
    VACCINE ||--o{ VACCINATION_RECORD : "vaccine used"
    FACILITY ||--o{ VACCINATION_RECORD : "administered at"
    VACCINE_BATCH ||--o{ VACCINATION_RECORD : "batch used"
    VACCINATION_RECORD ||--o| VACCINATION_RECORD : "replaces"
    VACCINATION_RECORD ||--o{ VACCINATION_REACTION : "has reactions"
    USERS ||--o{ VACCINATION_REACTION : "reported by"
```
