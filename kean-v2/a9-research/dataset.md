# Assignment 9 dataset audit

The local Kaggle mirror comprises 17 Parquet files and 431,371 rows, with 77 numeric flow features and a label column. The raw files contained 0 missing cells, 0 infinite cells and 5,049 exact duplicate rows within their source partitions. Identifier columns were absent in this mirror. Cleaning retained 121,088 training-pool and 297,790 test-pool rows. Testing overlap removal excluded 6,198 rows. Conflicting-label feature-pattern removal excluded 11 training and 8 testing rows. Each repeat used 6,000 training, 2,000 validation and 6,000 testing records. The original family proportions are retained approximately through stratified sampling. Full class counts, per-file hashes and the selected transformed features are saved with the experiment. The Kaggle mirror is a cleaned third-party representation of the original collection.

## Class counts

### Raw training

| Label | Records |

| --- | ---: |

| Syn | 48840 |

| Benign | 46427 |

| UDP | 18090 |

| MSSQL | 8523 |

| LDAP | 1906 |

| Portmap | 685 |

| NetBIOS | 644 |

| UDPLag | 55 |

### Raw testing

| Label | Records |

| --- | ---: |

| DrDoS_NTP | 121368 |

| TFTP | 98917 |

| Benign | 51404 |

| DrDoS_UDP | 10420 |

| UDP-lag | 8872 |

| DrDoS_MSSQL | 6212 |

| DrDoS_DNS | 3669 |

| DrDoS_SNMP | 2717 |

| DrDoS_LDAP | 1440 |

| DrDoS_NetBIOS | 598 |

| Syn | 533 |

| WebDDoS | 51 |

## Files

| File | Rows | SHA-256 |

| --- | ---: | --- |

| LDAP-training.parquet | 6715 | 46d83c573763106ddd12c12fcc62d0d0969a681afd8ea77c8db7ad7c118f7939 |

| MSSQL-training.parquet | 10974 | 8a914264139819944b8a9e6cb0629a00d49d7bfe84c8bfd944473d236e072dda |

| NetBIOS-training.parquet | 1631 | 4ae45526273c75b2e952aacb4c6697ecf8d28ec48253585643c371d87ed15b4e |

| Portmap-training.parquet | 5105 | c6752b53a3fe76c05f5e50187b4903142ad3ef400a347dc82eed8be8b7dacc0c |

| Syn-training.parquet | 70336 | 7423ec55f42ee81fd60d2e8596bed4eb6a9be6c7ce0f107934f45b27ca68e5e6 |

| UDP-training.parquet | 17770 | 4ca5ff30e4a5ae6dd1ef850fc5c3a36e7640d3fc8b63ed33c71f89209dbc5034 |

| UDPLag-training.parquet | 12639 | 4cfc02ae5b654b8d840102a9827300c2f1deaa4162f799a765c65c029aa35cc9 |

| DNS-testing.parquet | 6703 | a7083f6802cf25450b0552f24fce48a2d7083f67ad02db590b75ffeb45b2e668 |

| LDAP-testing.parquet | 2831 | 166026caa6df805d4cdfb5398d49f9a2d1b166d4f1a730410a27ae197d78ac5a |

| MSSQL-testing.parquet | 8083 | e957fa4e0018b5e4f5c5bca384bd39b5d7a5e3fa1f75bf5a811f31b90c60b0cb |

| NetBIOS-testing.parquet | 2225 | f4025dfb9b536e66bb61e9f0dbea704bd3be97861cbf77da23f217f54f61a56e |

| NTP-testing.parquet | 134674 | dfc492a5b8529197f1b0af95974d2ff44b3ff28c54b5f2387617ff96d1d6e933 |

| SNMP-testing.parquet | 4018 | db2d02107eeaff243b1855d95866bae413926f131078f18f172910b061b9e0b4 |

| Syn-testing.parquet | 907 | 5b45d05031abfdb01a24c01d5cd8b02865cf0955ecc27ef8b994543ced8a543d |

| TFTP-testing.parquet | 121833 | 5395c8c41625bd622bfbb9fa19e024894088964e4390108ae233a27ccb3720c8 |

| UDP-testing.parquet | 12462 | 41e9c1c677d117f0622443b360c804cacf006e9a22f73b733e44bf9401db654b |

| UDPLag-testing.parquet | 12465 | 704b9f1969f00d7bb4200ae27966a22a19958c26a8a2fd5992975db08551fd08 |
