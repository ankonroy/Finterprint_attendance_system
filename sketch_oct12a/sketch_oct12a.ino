#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN  5
#define RST_PIN 4

MFRC522 mfrc522(SS_PIN, RST_PIN);

void setup() {
  Serial.begin(115200);
  Serial.println();
  Serial.println("=== RFID-RC522 Setup Test ===");
  delay(1000);
  
  // Initialize SPI bus
  Serial.println("Initializing SPI bus...");
  SPI.begin();
  delay(500);
  
  // Initialize MFRC522
  Serial.println("Initializing RFID reader...");
  mfrc522.PCD_Init();
  delay(1000);
  
  // Test if reader is connected properly
  Serial.println("Testing RFID reader connection...");
  delay(500);
  
  // Check reader version
  byte version = mfrc522.PCD_ReadRegister(mfrc522.VersionReg);
  Serial.print("MFRC522 Version: 0x");
  Serial.println(version, HEX);
  delay(500);
  
  if (version == 0x00 || version == 0xFF) {
    Serial.println("❌ ERROR: RFID reader not found! Check wiring.");
    Serial.println("Please check:");
    Serial.println("- 3.3V and GND connections");
    Serial.println("- SPI pins (SDA, SCK, MISO, MOSI)");
    Serial.println("- RST pin connection");
    while(1); // Stop here if reader not found
  } else {
    Serial.println("✅ RFID reader detected successfully!");
  }
  
  delay(1000);
  Serial.println();
  Serial.println("=== Ready to Read Cards ===");
  Serial.println("Place RFID card near the reader...");
  Serial.println();
}

void loop() {
  Serial.println("Scanning for cards...");
  delay(1000);
  
  // Step 1: Look for new cards
  if (!mfrc522.PICC_IsNewCardPresent()) {
    Serial.println("No card detected.");
    delay(2000);
    return;
  }
  Serial.println("✅ Card detected!");
  delay(500);
  
  // Step 2: Read card serial
  Serial.println("Reading card data...");
  if (!mfrc522.PICC_ReadCardSerial()) {
    Serial.println("❌ Failed to read card data.");
    delay(2000);
    return;
  }
  Serial.println("✅ Card data read successfully!");
  delay(500);
  
  // Step 3: Display UID
  Serial.print("Card UID:");
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    Serial.print(mfrc522.uid.uidByte[i] < 0x10 ? " 0" : " ");
    Serial.print(mfrc522.uid.uidByte[i], HEX);
  }
  Serial.println();
  delay(500);
  
  // Step 4: Display card type
  Serial.print("Card Type: ");
  MFRC522::PICC_Type piccType = mfrc522.PICC_GetType(mfrc522.uid.sak);
  Serial.println(mfrc522.PICC_GetTypeName(piccType));
  delay(500);
  
  // Step 5: Clean up
  Serial.println("Resetting reader for next scan...");
  mfrc522.PICC_HaltA();
  delay(1000);
  
  Serial.println();
  Serial.println("=== Ready for next card ===");
  Serial.println();
  delay(2000);
}