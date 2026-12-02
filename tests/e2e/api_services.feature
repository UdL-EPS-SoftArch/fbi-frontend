Feature: HAL domain services
  In order to build pages on top of the backend
  As a frontend developer
  I want the typed HAL services to read the domain resources

  Scenario: Services list subjects and tests and follow HAL links
    Given I open the main page
    When I click the button "Login"
    And I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I open the API check page
    Then the "Subjects service" check should be OK
    And the "Tests service" check should be OK
    And the "Test subject link" check should be OK
