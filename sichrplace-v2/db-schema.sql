CREATE TABLE Apartments (
    Id                INT IDENTITY(1,1) PRIMARY KEY,
    Title             NVARCHAR(200)      NOT NULL,
    Description       NVARCHAR(MAX)      NULL,
    AddressLine       NVARCHAR(255)      NOT NULL,
    City              NVARCHAR(100)      NOT NULL,
    PostalCode        NVARCHAR(20)       NULL,

    MonthlyRentEUR    INT                NOT NULL,
    UtilitiesIncluded BIT                NOT NULL DEFAULT 0,
    WifiIncluded      BIT                NOT NULL DEFAULT 0,
    CleaningIncluded  BIT                NOT NULL DEFAULT 0,
    OtherIncluded     NVARCHAR(255)      NULL,

    PropertyType      NVARCHAR(50)       NOT NULL,
    SizeSqm           INT                NULL,
    Rooms             INT                NULL,
    SingleBeds        INT                NULL,
    DoubleBeds        INT                NULL,

    Furnished         BIT                NOT NULL DEFAULT 0,
    PetsAllowed       BIT                NOT NULL DEFAULT 0,
    IsExchangeOffer   BIT                NOT NULL DEFAULT 0,
    MinStayDays       INT                NULL,

    MoveInDate        DATE               NULL,
    MoveOutDate       DATE               NULL,
    EarliestMoveIn    DATE               NULL,
    FlexibleTimeslot  BIT                NOT NULL DEFAULT 0,

    HasWashingMachine BIT                NOT NULL DEFAULT 0,
    HasDryer          BIT                NOT NULL DEFAULT 0,
    HasDishwasher     BIT                NOT NULL DEFAULT 0,
    HasTV             BIT                NOT NULL DEFAULT 0,
    HasLift           BIT                NOT NULL DEFAULT 0,
    HasKitchen        BIT                NOT NULL DEFAULT 0,
    HasAirCon         BIT                NOT NULL DEFAULT 0,
    HasWifi           BIT                NOT NULL DEFAULT 0,
    HasHeating        BIT                NOT NULL DEFAULT 0,
    HasPrivateBathroom BIT               NOT NULL DEFAULT 0,
    WheelchairAccessible BIT             NOT NULL DEFAULT 0,

    LandlordId        INT                NOT NULL,
    CreatedAt         DATETIME2          NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt         DATETIME2          NOT NULL DEFAULT SYSUTCDATETIME(),
    IsActive          BIT                NOT NULL DEFAULT 1
);
