Feature: HAL domain services
  In order to build pages on top of the backend
  As a frontend developer
  I want the typed HAL services to read the domain resources

  Scenario: Services list subjects and tests and follow HAL links
    Given the student has a test linked to a subject
    And I am logged in as a student
    When I open the API check page
    Then the "Subjects service" check should be OK
    And the "Tests service" check should be OK
    And the "Test subject link" check should be OK
    And the HAL checks should show a subject and a linked test
